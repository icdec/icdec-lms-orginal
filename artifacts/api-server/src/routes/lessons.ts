import { Router, type IRouter } from "express";
import {
  Course,
  Lesson,
  extractYoutubeId,
  serializeLesson,
} from "../lib/models";
import { loadDbUser } from "../lib/auth";
import mongoose from "mongoose";

const router: IRouter = Router({ mergeParams: true });

router.get("/courses/:courseId/lessons", async (req, res): Promise<void> => {
  const courseId = Array.isArray(req.params.courseId)
    ? req.params.courseId[0]
    : req.params.courseId;

  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    res.json([]);
    return;
  }

  const lessons = await Lesson.find({
    courseId: new mongoose.Types.ObjectId(courseId),
  }).sort({ order: 1 });
  res.json(lessons.map(serializeLesson));
});

router.post(
  "/courses/:courseId/lessons",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const courseId = Array.isArray(req.params.courseId)
      ? req.params.courseId[0]
      : req.params.courseId;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    if (role === "instructor") {
      const course = await Course.findById(courseId);
      if (!course || course.instructorId !== req.userId) {
        res
          .status(403)
          .json({ error: "Forbidden: you do not own this course" });
        return;
      }
    }

    const {
      title,
      description,
      youtubeUrl,
      materialUrl,
      duration,
      order,
      isFree,
    } = req.body;
    if (!title || !description || !youtubeUrl) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const youtubeId = extractYoutubeId(youtubeUrl);
    const lesson = await Lesson.create({
      courseId: new mongoose.Types.ObjectId(courseId),
      title,
      description,
      youtubeUrl,
      youtubeId,
      materialUrl: materialUrl || null,
      duration: duration ?? 0,
      order: order ?? 0,
      isFree: isFree ?? false,
    });

    res.status(201).json(serializeLesson(lesson));
  },
);

router.get(
  "/courses/:courseId/lessons/:lessonId",
  async (req, res): Promise<void> => {
    const lessonId = Array.isArray(req.params.lessonId)
      ? req.params.lessonId[0]
      : req.params.lessonId;

    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
      res.status(404).json({ error: "Lesson not found" });
      return;
    }

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      res.status(404).json({ error: "Lesson not found" });
      return;
    }

    res.json(serializeLesson(lesson));
  },
);

router.patch(
  "/courses/:courseId/lessons/:lessonId",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const courseId = Array.isArray(req.params.courseId)
      ? req.params.courseId[0]
      : req.params.courseId;
    const lessonId = Array.isArray(req.params.lessonId)
      ? req.params.lessonId[0]
      : req.params.lessonId;

    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
      res.status(404).json({ error: "Lesson not found" });
      return;
    }

    if (role === "instructor") {
      const course = await Course.findById(courseId);
      if (!course || course.instructorId !== req.userId) {
        res
          .status(403)
          .json({ error: "Forbidden: you do not own this course" });
        return;
      }
    }

    const updateData = { ...req.body };
    if (typeof updateData.materialUrl !== "undefined") {
      updateData.materialUrl = updateData.materialUrl || null;
    }
    if (updateData.youtubeUrl) {
      updateData.youtubeId = extractYoutubeId(updateData.youtubeUrl);
    }

    const lesson = await Lesson.findByIdAndUpdate(
      lessonId,
      { $set: updateData },
      { new: true },
    );
    if (!lesson) {
      res.status(404).json({ error: "Lesson not found" });
      return;
    }

    res.json(serializeLesson(lesson));
  },
);

router.delete(
  "/courses/:courseId/lessons/:lessonId",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    const { role } = req.dbUser;
    if (role !== "instructor" && role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const courseId = Array.isArray(req.params.courseId)
      ? req.params.courseId[0]
      : req.params.courseId;
    const lessonId = Array.isArray(req.params.lessonId)
      ? req.params.lessonId[0]
      : req.params.lessonId;

    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
      res.status(404).json({ error: "Lesson not found" });
      return;
    }

    if (role === "instructor") {
      const course = await Course.findById(courseId);
      if (!course || course.instructorId !== req.userId) {
        res
          .status(403)
          .json({ error: "Forbidden: you do not own this course" });
        return;
      }
    }

    await Lesson.findByIdAndDelete(lessonId);
    res.sendStatus(204);
  },
);

export default router;
