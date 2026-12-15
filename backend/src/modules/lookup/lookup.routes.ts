
import { Router } from "express";

import {
  getBusinessTypes,
  getCurrencies,
  getCountries,
  getTimezones
} from "./lookup.controller.js";

const router = Router();

router.get("/business-types", getBusinessTypes);

router.get("/currencies", getCurrencies);

router.get("/countries", getCountries);

router.get("/timezones", getTimezones);

export default router;
