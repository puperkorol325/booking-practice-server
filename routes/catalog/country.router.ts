import { Router } from "express";
import { CatalogController } from "../../controllers/catalog/catalog.controller";

const countryRouter: Router = Router();

countryRouter.get("/", CatalogController.countries);

export default countryRouter;
