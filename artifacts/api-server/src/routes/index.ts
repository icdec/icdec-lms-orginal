import { Router, type IRouter } from "express";
import healthRouter from "./health";
import coursesRouter from "./courses";
import lessonsRouter from "./lessons";
import enrollmentsRouter from "./enrollments";
import usersRouter from "./users";
import categoriesRouter from "./categories";
import statsRouter from "./stats";
import uploadsRouter from "./uploads";

const router: IRouter = Router();

router.use(healthRouter);
router.use(coursesRouter);
router.use(lessonsRouter);
router.use(enrollmentsRouter);
router.use(usersRouter);
router.use(categoriesRouter);
router.use(statsRouter);
router.use(uploadsRouter);

export default router;
