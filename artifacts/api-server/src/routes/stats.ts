import { Router, type IRouter } from "express";
import { Course, Lesson, Enrollment, User } from "../lib/models";

const router: IRouter = Router();

router.get("/stats/dashboard", async (_req, res): Promise<void> => {
  const [
    totalUsers,
    totalCourses,
    totalEnrollments,
    publishedCourses,
    recentEnrollments,
  ] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Enrollment.countDocuments(),
    Course.countDocuments({ isPublished: true }),
    Enrollment.countDocuments({
      enrolledAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }),
  ]);

  const paidCourses = await Course.find({ isFree: false, isPublished: true });
  const totalRevenue = paidCourses.reduce((sum, c) => sum + c.price * c.enrollmentCount, 0);

  res.json({
    totalUsers,
    totalCourses,
    totalEnrollments,
    totalRevenue,
    recentEnrollments,
    publishedCourses,
    draftCourses: totalCourses - publishedCourses,
  });
});

router.get("/stats/popular-courses", async (_req, res): Promise<void> => {
  const courses = await Course.find({ isPublished: true })
    .sort({ enrollmentCount: -1 })
    .limit(5);

  res.json(
    courses.map((c) => ({
      courseId: c._id.toString(),
      title: c.title,
      enrollmentCount: c.enrollmentCount,
      thumbnail: c.thumbnail,
    }))
  );
});

export default router;
