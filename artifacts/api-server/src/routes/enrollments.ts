import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import {
  Enrollment,
  Course,
  Lesson,
  PaymentTransaction,
  serializeEnrollment,
} from "../lib/models";
import mongoose from "mongoose";

const router: IRouter = Router();

const requireAuth = (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = auth.userId;
  next();
};

const getXenditSecretKey = () => process.env.XENDIT_SECRET_KEY || "";

const getXenditHeaders = () => {
  const secret = getXenditSecretKey();
  const auth = Buffer.from(`${secret}:`).toString("base64");
  return {
    Authorization: `Basic ${auth}`,
    "Content-Type": "application/json",
    "api-version": "2022-07-31",
  };
};

const isPaidCourse = (course: any) =>
  !course.isFree && Number(course.price || 0) > 0;

const mapXenditQrStatus = (
  status: string,
): "PENDING" | "PAID" | "EXPIRED" | "FAILED" => {
  const normalized = String(status || "").toUpperCase();
  if (["SUCCEEDED", "COMPLETED", "PAID"].includes(normalized)) return "PAID";
  if (["EXPIRED", "INACTIVE"].includes(normalized)) return "EXPIRED";
  if (["FAILED"].includes(normalized)) return "FAILED";
  return "PENDING";
};

const hasPaidQrCode = async (qrCodeId: string): Promise<boolean> => {
  const response = await fetch(
    `https://api.xendit.co/qr_codes/${qrCodeId}/payments`,
    {
      method: "GET",
      headers: getXenditHeaders(),
    },
  );

  if (!response.ok) {
    return false;
  }

  const payments = (await response.json()) as any[];
  return payments.some((payment) =>
    ["SUCCEEDED", "COMPLETED", "PAID"].includes(
      String(payment?.status || "").toUpperCase(),
    ),
  );
};

router.get(
  "/enrollments",
  requireAuth,
  async (req: any, res): Promise<void> => {
    const enrollments = await Enrollment.find({ userId: req.userId });

    const courseIds = enrollments.map((e) => e.courseId);
    const courses = await Course.find({ _id: { $in: courseIds } });
    const courseMap = new Map(courses.map((c) => [c._id.toString(), c]));

    const lessonCounts = await Lesson.aggregate([
      { $match: { courseId: { $in: courseIds } } },
      {
        $group: {
          _id: "$courseId",
          count: { $sum: 1 },
          duration: { $sum: "$duration" },
        },
      },
    ]);
    const statsMap = new Map(lessonCounts.map((lc) => [lc._id.toString(), lc]));

    const results = [];
    for (const enrollment of enrollments) {
      const courseIdStr = (
        enrollment.courseId as mongoose.Types.ObjectId
      ).toString();
      const course = courseMap.get(courseIdStr);
      if (!course) continue;
      const stat = statsMap.get(courseIdStr);
      results.push(
        serializeEnrollment(
          enrollment,
          course,
          stat?.count || 0,
          stat?.duration || 0,
        ),
      );
    }

    res.json(results);
  },
);

router.post(
  "/enrollments",
  requireAuth,
  async (req: any, res): Promise<void> => {
    const { courseId, qrisPaymentId } = req.body;

    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      res.status(400).json({ error: "Invalid course ID" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const existing = await Enrollment.findOne({
      userId: req.userId,
      courseId: new mongoose.Types.ObjectId(courseId),
    });
    if (existing) {
      res.status(400).json({ error: "Already enrolled in this course" });
      return;
    }

    if (isPaidCourse(course)) {
      const secret = getXenditSecretKey();
      if (!secret) {
        res.status(500).json({
          error:
            "Xendit configuration missing. Required env: XENDIT_SECRET_KEY",
        });
        return;
      }

      if (!qrisPaymentId || typeof qrisPaymentId !== "string") {
        res
          .status(400)
          .json({ error: "QRIS payment is required for this course" });
        return;
      }

      const paymentTx = await PaymentTransaction.findOne({
        xenditQrId: qrisPaymentId,
        userId: req.userId,
        courseId: new mongoose.Types.ObjectId(courseId),
      });
      if (!paymentTx) {
        res.status(400).json({ error: "Invalid payment transaction" });
        return;
      }
      if (paymentTx.consumedAt) {
        res.status(400).json({ error: "Payment transaction already used" });
        return;
      }

      const paid =
        paymentTx.status === "PAID" || (await hasPaidQrCode(qrisPaymentId));
      if (!paid) {
        res.status(400).json({ error: "Payment is not completed yet" });
        return;
      }

      paymentTx.status = "PAID";
      paymentTx.paidAt = paymentTx.paidAt || new Date();
      await paymentTx.save();
    }

    const enrollment = await Enrollment.create({
      userId: req.userId,
      courseId: new mongoose.Types.ObjectId(courseId),
      completedLessons: [],
      progress: 0,
      enrolledAt: new Date(),
      lastAccessedAt: null,
    });

    await Course.findByIdAndUpdate(courseId, { $inc: { enrollmentCount: 1 } });

    const [lessonStats] = await Lesson.aggregate([
      { $match: { courseId: new mongoose.Types.ObjectId(courseId) } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          duration: { $sum: "$duration" },
        },
      },
    ]);

    if (isPaidCourse(course) && typeof qrisPaymentId === "string") {
      await PaymentTransaction.findOneAndUpdate(
        {
          xenditQrId: qrisPaymentId,
          userId: req.userId,
          courseId: new mongoose.Types.ObjectId(courseId),
        },
        {
          $set: {
            status: "PAID",
            paidAt: new Date(),
            consumedAt: new Date(),
          },
        },
      );
    }

    res
      .status(201)
      .json(
        serializeEnrollment(
          enrollment,
          course,
          lessonStats?.count || 0,
          lessonStats?.duration || 0,
        ),
      );
  },
);

router.post(
  "/enrollments/qris",
  requireAuth,
  async (req: any, res): Promise<void> => {
    const { courseId } = req.body;

    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      res.status(400).json({ error: "Invalid course ID" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    if (!isPaidCourse(course)) {
      res
        .status(400)
        .json({ error: "QRIS payment only required for non-free courses" });
      return;
    }

    const existing = await Enrollment.findOne({
      userId: req.userId,
      courseId: new mongoose.Types.ObjectId(courseId),
    });
    if (existing) {
      res.status(400).json({ error: "Already enrolled in this course" });
      return;
    }

    const secret = getXenditSecretKey();
    if (!secret) {
      res.status(500).json({
        error: "Xendit configuration missing. Required env: XENDIT_SECRET_KEY",
      });
      return;
    }

    const amount = Math.max(1, Math.round(Number(course.price || 0)));
    const referenceId = `course-${courseId}-user-${req.userId}-${Date.now()}`;

    const response = await fetch("https://api.xendit.co/qr_codes", {
      method: "POST",
      headers: getXenditHeaders(),
      body: JSON.stringify({
        reference_id: referenceId,
        type: "DYNAMIC",
        currency: "IDR",
        amount,
      }),
    });

    const payload: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Xendit Error Payload:", payload);
      res.status(500).json({
        error: payload?.message || "Failed to create Xendit QRIS payment",
      });
      return;
    }

    await PaymentTransaction.create({
      userId: req.userId,
      courseId: new mongoose.Types.ObjectId(courseId),
      xenditQrId: payload.id,
      referenceId: payload.reference_id || referenceId,
      amount,
      currency: payload.currency || "IDR",
      status: mapXenditQrStatus(payload.status),
      expiresAt: payload.expires_at ? new Date(payload.expires_at) : null,
      xenditPayload: payload,
    });

    res.status(201).json({
      id: payload.id,
      referenceId: payload.reference_id,
      amount,
      currency: payload.currency || "IDR",
      qrString: payload.qr_string,
      status: payload.status,
      expiresAt: payload.expires_at,
    });
  },
);

router.get(
  "/enrollments/qris/:paymentId/status",
  requireAuth,
  async (req: any, res): Promise<void> => {
    const paymentId = Array.isArray(req.params.paymentId)
      ? req.params.paymentId[0]
      : req.params.paymentId;
    if (!paymentId) {
      res.status(400).json({ error: "Invalid payment ID" });
      return;
    }

    const paymentTx = await PaymentTransaction.findOne({
      xenditQrId: paymentId,
      userId: req.userId,
    });
    if (!paymentTx) {
      res.status(404).json({ error: "Payment transaction not found" });
      return;
    }

    const secret = getXenditSecretKey();
    if (!secret) {
      res.status(500).json({
        error: "Xendit configuration missing. Required env: XENDIT_SECRET_KEY",
      });
      return;
    }

    const [qrResponse, paymentsResponse] = await Promise.all([
      fetch(`https://api.xendit.co/qr_codes/${paymentId}`, {
        method: "GET",
        headers: getXenditHeaders(),
      }),
      fetch(`https://api.xendit.co/qr_codes/${paymentId}/payments`, {
        method: "GET",
        headers: getXenditHeaders(),
      }),
    ]);

    const qrPayload: any = await qrResponse.json().catch(() => ({}));
    const paymentsPayload: any = await paymentsResponse.json().catch(() => []);

    if (!qrResponse.ok) {
      res.status(500).json({
        error: qrPayload?.message || "Failed to fetch payment status",
      });
      return;
    }

    const paid = Array.isArray(paymentsPayload)
      ? paymentsPayload.some((payment: any) =>
          ["SUCCEEDED", "COMPLETED", "PAID"].includes(
            String(payment?.status || "").toUpperCase(),
          ),
        )
      : false;

    await PaymentTransaction.findOneAndUpdate(
      { _id: paymentTx._id },
      {
        $set: {
          status: paid ? "PAID" : mapXenditQrStatus(qrPayload.status),
          paidAt: paid ? paymentTx.paidAt || new Date() : paymentTx.paidAt,
          expiresAt: qrPayload.expires_at
            ? new Date(qrPayload.expires_at)
            : paymentTx.expiresAt,
          xenditPayload: {
            qr: qrPayload,
            payments: Array.isArray(paymentsPayload) ? paymentsPayload : [],
          },
        },
      },
    );

    res.json({
      id: qrPayload.id || paymentId,
      status: qrPayload.status || "UNKNOWN",
      paid,
      payments: Array.isArray(paymentsPayload) ? paymentsPayload : [],
      expiresAt: qrPayload.expires_at,
    });
  },
);

router.post("/webhooks/xendit/qris", async (req: any, res): Promise<void> => {
  const configuredToken = process.env.XENDIT_WEBHOOK_TOKEN || "";
  if (!configuredToken) {
    res.status(500).json({ error: "Xendit webhook token is not configured" });
    return;
  }

  const callbackToken = req.header("x-callback-token");
  if (!callbackToken || callbackToken !== configuredToken) {
    res.status(401).json({ error: "Invalid webhook token" });
    return;
  }

  const event = req.body || {};
  const data = event.data || {};
  const qrId =
    data?.qr_code?.id ||
    data?.id ||
    event?.qr_code?.id ||
    event?.qr_code_id ||
    event?.id;

  if (!qrId || typeof qrId !== "string") {
    res.status(400).json({ error: "QR code id not found in webhook payload" });
    return;
  }

  const webhookStatus = mapXenditQrStatus(data?.status || event?.status || "");
  const updateFields: Record<string, unknown> = {
    status: webhookStatus,
    xenditPayload: event,
  };
  if (webhookStatus === "PAID") {
    updateFields.paidAt = new Date();
  }

  await PaymentTransaction.findOneAndUpdate(
    { xenditQrId: qrId },
    {
      $set: updateFields,
    },
  );

  res.json({ received: true });
});

router.delete(
  "/enrollments/:courseId",
  requireAuth,
  async (req: any, res): Promise<void> => {
    const courseId = Array.isArray(req.params.courseId)
      ? req.params.courseId[0]
      : req.params.courseId;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      res.status(404).json({ error: "Enrollment not found" });
      return;
    }

    const enrollment = await Enrollment.findOneAndDelete({
      userId: req.userId,
      courseId: new mongoose.Types.ObjectId(courseId),
    });

    if (enrollment) {
      await Course.findByIdAndUpdate(courseId, {
        $inc: { enrollmentCount: -1 },
      });
    }

    res.sendStatus(204);
  },
);

router.patch(
  "/enrollments/:courseId/progress",
  requireAuth,
  async (req: any, res): Promise<void> => {
    const courseId = Array.isArray(req.params.courseId)
      ? req.params.courseId[0]
      : req.params.courseId;
    const { lessonId, completed } = req.body;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      res.status(404).json({ error: "Enrollment not found" });
      return;
    }

    const enrollment = await Enrollment.findOne({
      userId: req.userId,
      courseId: new mongoose.Types.ObjectId(courseId),
    });

    if (!enrollment) {
      res.status(404).json({ error: "Enrollment not found" });
      return;
    }

    if (completed && !enrollment.completedLessons.includes(lessonId)) {
      enrollment.completedLessons = [...enrollment.completedLessons, lessonId];
      if (!enrollment.lessonCompletionTimes.get(lessonId)) {
        enrollment.lessonCompletionTimes.set(lessonId, new Date());
        enrollment.markModified("lessonCompletionTimes");
      }
    } else if (!completed) {
      enrollment.completedLessons = enrollment.completedLessons.filter(
        (id) => id !== lessonId,
      );
    }

    const totalLessons = await Lesson.countDocuments({
      courseId: new mongoose.Types.ObjectId(courseId),
    });
    const prevProgress = enrollment.progress;
    enrollment.progress =
      totalLessons > 0
        ? Math.round((enrollment.completedLessons.length / totalLessons) * 100)
        : 0;
    enrollment.lastAccessedAt = new Date();
    if (
      enrollment.progress === 100 &&
      prevProgress < 100 &&
      !enrollment.courseCompletedAt
    ) {
      enrollment.courseCompletedAt = new Date();
    }
    enrollment.markModified("completedLessons");
    await enrollment.save();

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const [lessonStats] = await Lesson.aggregate([
      { $match: { courseId: new mongoose.Types.ObjectId(courseId) } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          duration: { $sum: "$duration" },
        },
      },
    ]);

    res.json(
      serializeEnrollment(
        enrollment,
        course,
        lessonStats?.count || 0,
        lessonStats?.duration || 0,
      ),
    );
  },
);

export default router;
