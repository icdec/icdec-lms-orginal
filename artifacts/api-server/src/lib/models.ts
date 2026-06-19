import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  clerkId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  role: "student" | "instructor" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    clerkId: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    firstName: { type: String, default: null },
    lastName: { type: String, default: null },
    imageUrl: { type: String, default: null },
    role: {
      type: String,
      enum: ["student", "instructor", "admin"],
      default: "student",
    },
  },
  { timestamps: true },
);

export const User = mongoose.model<IUser>("User", UserSchema);

export interface ILesson extends Document {
  courseId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  youtubeUrl: string;
  youtubeId: string;
  materialUrl: string | null;
  duration: number;
  order: number;
  isFree: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LessonSchema = new Schema<ILesson>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    youtubeUrl: { type: String, required: true },
    youtubeId: { type: String, required: true },
    materialUrl: { type: String, default: null },
    duration: { type: Number, required: true, default: 0 },
    order: { type: Number, required: true, default: 0 },
    isFree: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Lesson = mongoose.model<ILesson>("Lesson", LessonSchema);

export interface ICourse extends Document {
  title: string;
  description: string;
  shortDescription: string;
  thumbnail: string | null;
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  price: number;
  isFree: boolean;
  language: string;
  instructor: string;
  instructorId: string;
  tags: string[];
  isPublished: boolean;
  enrollmentCount: number;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const CourseSchema = new Schema<ICourse>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    shortDescription: { type: String, required: true },
    thumbnail: { type: String, default: null },
    category: { type: String, required: true },
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    price: { type: Number, default: 0 },
    isFree: { type: Boolean, default: false },
    language: { type: String, default: "English" },
    instructor: { type: String, required: true },
    instructorId: { type: String, required: true },
    tags: [{ type: String }],
    isPublished: { type: Boolean, default: false },
    enrollmentCount: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Course = mongoose.model<ICourse>("Course", CourseSchema);

export interface ICategory extends Document {
  name: string;
  slug: string;
  icon: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    icon: { type: String, default: "Folder" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Category = mongoose.model<ICategory>("Category", CategorySchema);

export interface IEnrollment extends Document {
  userId: string;
  courseId: mongoose.Types.ObjectId;
  completedLessons: string[];
  lessonCompletionTimes: Map<string, Date>;
  progress: number;
  enrolledAt: Date;
  lastAccessedAt: Date | null;
  courseCompletedAt: Date | null;
}

const EnrollmentSchema = new Schema<IEnrollment>(
  {
    userId: { type: String, required: true },
    courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    completedLessons: [{ type: String }],
    lessonCompletionTimes: { type: Map, of: Date, default: {} },
    progress: { type: Number, default: 0 },
    enrolledAt: { type: Date, default: Date.now },
    lastAccessedAt: { type: Date, default: null },
    courseCompletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

EnrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export const Enrollment = mongoose.model<IEnrollment>(
  "Enrollment",
  EnrollmentSchema,
);

export interface IPaymentTransaction extends Document {
  userId: string;
  courseId: mongoose.Types.ObjectId;
  xenditQrId: string;
  referenceId: string;
  amount: number;
  currency: string;
  status: "PENDING" | "PAID" | "EXPIRED" | "FAILED";
  paidAt: Date | null;
  consumedAt: Date | null;
  expiresAt: Date | null;
  xenditPayload: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentTransactionSchema = new Schema<IPaymentTransaction>(
  {
    userId: { type: String, required: true, index: true },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },
    xenditQrId: { type: String, required: true, unique: true, index: true },
    referenceId: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "IDR" },
    status: {
      type: String,
      enum: ["PENDING", "PAID", "EXPIRED", "FAILED"],
      default: "PENDING",
    },
    paidAt: { type: Date, default: null },
    consumedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    xenditPayload: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

PaymentTransactionSchema.index({ userId: 1, courseId: 1, createdAt: -1 });

export const PaymentTransaction = mongoose.model<IPaymentTransaction>(
  "PaymentTransaction",
  PaymentTransactionSchema,
);

export function extractYoutubeId(url: string): string {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return url;
}

export function serializeCourse(
  course: ICourse,
  totalLessons = 0,
  totalDuration = 0,
) {
  return {
    id: (course._id as mongoose.Types.ObjectId).toString(),
    title: course.title,
    description: course.description,
    shortDescription: course.shortDescription,
    thumbnail: course.thumbnail,
    category: course.category,
    level: course.level,
    price: course.price,
    isFree: course.isFree,
    language: course.language,
    instructor: course.instructor,
    instructorId: course.instructorId,
    totalLessons,
    totalDuration,
    enrollmentCount: course.enrollmentCount,
    rating: course.rating,
    isPublished: course.isPublished,
    tags: course.tags,
    createdAt: course.createdAt.toISOString(),
    updatedAt: course.updatedAt.toISOString(),
  };
}

export function serializeLesson(lesson: ILesson) {
  return {
    id: (lesson._id as mongoose.Types.ObjectId).toString(),
    courseId: lesson.courseId.toString(),
    title: lesson.title,
    description: lesson.description,
    youtubeUrl: lesson.youtubeUrl,
    youtubeId: lesson.youtubeId,
    materialUrl: lesson.materialUrl,
    duration: lesson.duration,
    order: lesson.order,
    isFree: lesson.isFree,
    createdAt: lesson.createdAt.toISOString(),
    updatedAt: lesson.updatedAt.toISOString(),
  };
}

export function serializeUser(user: IUser, enrollmentCount = 0) {
  return {
    id: (user._id as mongoose.Types.ObjectId).toString(),
    clerkId: user.clerkId,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    imageUrl: user.imageUrl,
    role: user.role,
    enrollmentCount,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeEnrollment(
  enrollment: IEnrollment,
  course: ICourse,
  totalLessons = 0,
  totalDuration = 0,
) {
  const lessonCompletionTimes: Record<string, string> = {};
  if (enrollment.lessonCompletionTimes) {
    enrollment.lessonCompletionTimes.forEach((date, lessonId) => {
      lessonCompletionTimes[lessonId] = date.toISOString();
    });
  }

  return {
    id: (enrollment._id as mongoose.Types.ObjectId).toString(),
    userId: enrollment.userId,
    courseId: (enrollment.courseId as mongoose.Types.ObjectId).toString(),
    course: serializeCourse(course, totalLessons, totalDuration),
    completedLessons: enrollment.completedLessons,
    lessonCompletionTimes,
    progress: enrollment.progress,
    enrolledAt: enrollment.enrolledAt.toISOString(),
    lastAccessedAt: enrollment.lastAccessedAt
      ? enrollment.lastAccessedAt.toISOString()
      : null,
    courseCompletedAt: enrollment.courseCompletedAt
      ? enrollment.courseCompletedAt.toISOString()
      : null,
  };
}

export function serializeCategory(category: ICategory, courseCount = 0) {
  return {
    id: (category._id as mongoose.Types.ObjectId).toString(),
    name: category.name,
    slug: category.slug,
    icon: category.icon,
    isActive: category.isActive,
    courseCount,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}
