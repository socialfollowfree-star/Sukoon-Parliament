import { Router, type IRouter } from "express";
import healthRouter from "./health";
import electionsRouter from "./elections";
import categoriesRouter from "./categories";
import candidatesRouter from "./candidates";
import ballotRouter from "./ballot";
import kioskRouter from "./kiosk";
import adminRouter from "./admin";
import uploadsRouter from "./uploads";

const router: IRouter = Router();

router.use(healthRouter);
router.use(electionsRouter);
router.use(categoriesRouter);
router.use(candidatesRouter);
router.use(ballotRouter);
router.use(kioskRouter);
router.use(adminRouter);
router.use(uploadsRouter);

export default router;
