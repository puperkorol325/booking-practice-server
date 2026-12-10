import { Router } from "express";
import { FeatureController } from "../../controllers/feature/feature.controller";

const featureRouter: Router = Router();

featureRouter.get("/", FeatureController.list);

export default featureRouter;
