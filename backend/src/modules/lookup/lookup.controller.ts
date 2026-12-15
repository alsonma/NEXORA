
import { Request, Response } from "express";

import {
  businessTypes,
  currencies,
  countries,
  timezones
} from "./lookup.data.js";

// Get business types
export const getBusinessTypes = (
  req: Request,
  res: Response
) => {
  return res.status(200).json({
    success: true,
    data: businessTypes
  });
};

// Get currencies
export const getCurrencies = (
  req: Request,
  res: Response
) => {
  return res.status(200).json({
    success: true,
    data: currencies
  });
};

// Get countries
export const getCountries = (
  req: Request,
  res: Response
) => {
  return res.status(200).json({
    success: true,
    data: countries
  });
};

// Get timezones
export const getTimezones = (
  req: Request,
  res: Response
) => {
  return res.status(200).json({
    success: true,
    data: timezones
  });
};
