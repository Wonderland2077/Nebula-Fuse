import { Router, type IRouter } from "express";
import healthRouter from "./health";
import graphsRouter from "./graphs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(graphsRouter);

export default router;
