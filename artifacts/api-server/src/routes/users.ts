import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { User, Enrollment, serializeUser } from "../lib/models";
import { loadDbUser, requireRole } from "../lib/auth";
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

router.get("/users/me", requireAuth, async (req: any, res): Promise<void> => {
  let user = await User.findOne({ clerkId: req.userId });
  if (!user) {
    res.status(404).json({ error: "User not found. Please sync first." });
    return;
  }
  const enrollmentCount = await Enrollment.countDocuments({ userId: req.userId });
  res.json(serializeUser(user, enrollmentCount));
});

router.post("/users/me/sync", async (req: any, res): Promise<void> => {
  const auth = getAuth(req as any);
  const clerkId = auth?.userId;
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { email, firstName, lastName, imageUrl } = req.body || {};

  let user = await User.findOne({ clerkId });
  if (!user) {
    user = await User.create({
      clerkId,
      email: email || `${clerkId}@unknown.com`,
      firstName: firstName || null,
      lastName: lastName || null,
      imageUrl: imageUrl || null,
      role: "student",
    });
  } else {
    if (email) user.email = email;
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (imageUrl !== undefined) user.imageUrl = imageUrl;
    await user.save();
  }

  const enrollmentCount = await Enrollment.countDocuments({ userId: clerkId });
  res.json(serializeUser(user, enrollmentCount));
});

router.get("/users", ...requireRole("admin"), async (_req, res): Promise<void> => {
  const { page = "1", limit = "20", search } = _req.query as Record<string, string>;
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 20;

  const filter: Record<string, unknown> = {};
  if (search) {
    filter.$or = [
      { email: { $regex: search, $options: "i" } },
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
    ];
  }

  const total = await User.countDocuments(filter);
  const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  const clerkIds = users.map((u) => u.clerkId);
  const enrollmentCounts = await Enrollment.aggregate([
    { $match: { userId: { $in: clerkIds } } },
    { $group: { _id: "$userId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(enrollmentCounts.map((e) => [e._id, e.count]));

  res.json({
    users: users.map((u) => serializeUser(u, countMap.get(u.clerkId) || 0)),
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

router.get("/users/:userId", requireAuth, async (req, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;

  let user;
  if (mongoose.Types.ObjectId.isValid(userId)) {
    user = await User.findById(userId);
  } else {
    user = await User.findOne({ clerkId: userId });
  }

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const enrollmentCount = await Enrollment.countDocuments({ userId: user.clerkId });
  res.json(serializeUser(user, enrollmentCount));
});

router.patch("/users/:userId", ...requireRole("admin"), async (req: any, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;

  const allowedFields = ["role", "firstName", "lastName", "imageUrl", "email"];
  const updateData: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (req.body[key] !== undefined) updateData[key] = req.body[key];
  }

  if (updateData.role && !["student", "instructor", "admin"].includes(updateData.role as string)) {
    res.status(400).json({ error: "Invalid role" });
    return;
  }

  let user;
  if (mongoose.Types.ObjectId.isValid(userId)) {
    user = await User.findByIdAndUpdate(userId, { $set: updateData }, { new: true });
  } else {
    user = await User.findOneAndUpdate({ clerkId: userId }, { $set: updateData }, { new: true });
  }

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const enrollmentCount = await Enrollment.countDocuments({ userId: user.clerkId });
  res.json(serializeUser(user, enrollmentCount));
});

router.delete("/users/:userId", ...requireRole("admin"), async (req: any, res): Promise<void> => {
  const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;

  let user;
  if (mongoose.Types.ObjectId.isValid(userId)) {
    user = await User.findByIdAndDelete(userId);
  } else {
    user = await User.findOneAndDelete({ clerkId: userId });
  }

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
