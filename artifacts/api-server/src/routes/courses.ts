import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import {
  Course,
  Lesson,
  User,
  extractYoutubeId,
  serializeCourse,
  serializeLesson,
} from "../lib/models";
import { loadDbUser, requireRole } from "../lib/auth";
import mongoose from "mongoose";

const router: IRouter = Router();

router.get("/courses", async (req, res): Promise<void> => {
  const {
    category,
    search,
    level,
    page = "1",
    limit = "12",
  } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 12;

  const filter: Record<string, unknown> = { isPublished: true };
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { instructor: { $regex: search, $options: "i" } },
    ];
  }

  const total = await Course.countDocuments(filter);
  const courses = await Course.find(filter)
    .sort({ enrollmentCount: -1 })
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  const courseIds = courses.map((c) => c._id);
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

  res.json({
    courses: courses.map((c) => {
      const stat = statsMap.get((c._id as mongoose.Types.ObjectId).toString());
      return serializeCourse(c, stat?.count || 0, stat?.duration || 0);
    }),
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

router.get("/courses/featured", async (_req, res): Promise<void> => {
  const courses = await Course.find({}).sort({ enrollmentCount: -1 }).limit(8);

  const courseIds = courses.map((c) => c._id);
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

  res.json(
    courses.map((c) => {
      const stat = statsMap.get((c._id as mongoose.Types.ObjectId).toString());
      return serializeCourse(c, stat?.count || 0, stat?.duration || 0);
    }),
  );
});

router.get(
  "/courses/mine",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const {
      search,
      page = "1",
      limit = "20",
    } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;

    // Build ownership condition using the same req.userId stored at course creation time
    const conditions: Record<string, unknown>[] = [];
    if (role === "instructor") {
      conditions.push({ instructorId: req.userId });
    }
    if (search) {
      conditions.push({
        $or: [
          { title: { $regex: search, $options: "i" } },
          { instructor: { $regex: search, $options: "i" } },
        ],
      });
    }
    const filter: Record<string, unknown> =
      conditions.length === 0
        ? {}
        : conditions.length === 1
          ? conditions[0]
          : { $and: conditions };

    const [aggStats] = await Course.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          publishedCount: { $sum: { $cond: ["$isPublished", 1, 0] } },
          draftCount: { $sum: { $cond: ["$isPublished", 0, 1] } },
          totalStudents: { $sum: "$enrollmentCount" },
        },
      },
    ]);
    const total = aggStats?.total ?? 0;
    const publishedCount = aggStats?.publishedCount ?? 0;
    const draftCount = aggStats?.draftCount ?? 0;
    const totalStudents = aggStats?.totalStudents ?? 0;

    const courses = await Course.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    const courseIds = courses.map((c) => c._id);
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

    res.json({
      courses: courses.map((c) => {
        const stat = statsMap.get(
          (c._id as mongoose.Types.ObjectId).toString(),
        );
        return serializeCourse(c, stat?.count || 0, stat?.duration || 0);
      }),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
      publishedCount,
      draftCount,
      totalStudents,
    });
  },
);

router.get("/courses/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ error: "Course not found" });
    return;
  }

  const course = await Course.findById(id);
  if (!course) {
    res.status(404).json({ error: "Course not found" });
    return;
  }

  const lessons = await Lesson.find({ courseId: course._id }).sort({
    order: 1,
  });
  const totalDuration = lessons.reduce((sum, l) => sum + l.duration, 0);

  res.json({
    ...serializeCourse(course, lessons.length, totalDuration),
    lessons: lessons.map(serializeLesson),
  });
});

router.post(
  "/courses",
  ...requireRole("instructor", "admin"),
  async (req: any, res): Promise<void> => {
    const {
      title,
      description,
      shortDescription,
      thumbnail,
      category,
      level,
      price,
      isFree,
      language,
      instructor,
      tags,
      isPublished,
    } = req.body;

    if (!title || !description || !shortDescription || !category) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const fallbackInstructor = [req.dbUser?.firstName, req.dbUser?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    const instructorName =
      typeof instructor === "string" && instructor.trim().length > 0
        ? instructor.trim()
        : fallbackInstructor || req.dbUser?.email || "Instructor";

    const course = await Course.create({
      title,
      description,
      shortDescription,
      thumbnail: thumbnail || null,
      category,
      level: level || "beginner",
      price: price ?? 0,
      isFree: isFree ?? false,
      language: language || "English",
      instructor: instructorName,
      instructorId: req.userId,
      tags: tags || [],
      isPublished: isPublished ?? false,
    });

    res.status(201).json(serializeCourse(course, 0, 0));
  },
);

router.patch(
  "/courses/:id",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const course = await Course.findById(id);
    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    if (role === "instructor" && course.instructorId !== req.userId) {
      res.status(403).json({ error: "Forbidden: you do not own this course" });
      return;
    }

    const updated = await Course.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true },
    );
    if (!updated) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const [lessonStats] = await Lesson.aggregate([
      { $match: { courseId: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          duration: { $sum: "$duration" },
        },
      },
    ]);

    res.json(
      serializeCourse(
        updated,
        lessonStats?.count || 0,
        lessonStats?.duration || 0,
      ),
    );
  },
);

router.delete(
  "/courses/:id",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const course = await Course.findById(id);
    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    if (role === "instructor" && course.instructorId !== req.userId) {
      res.status(403).json({ error: "Forbidden: you do not own this course" });
      return;
    }

    await Course.findByIdAndDelete(id);
    await Lesson.deleteMany({ courseId: new mongoose.Types.ObjectId(id) });

    res.sendStatus(204);
  },
);

export default router;
