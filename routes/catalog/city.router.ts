import { Router } from "express";
import { CatalogController } from "../../controllers/catalog/catalog.controller";

const cityRouter: Router = Router();

cityRouter.get("/", CatalogController.cities);

export default cityRouter;
