import { z } from "zod";

const optionalText = (maxLength: number) =>
  z.preprocess(
    (value) => value === "" ? undefined : value,
    z.string().trim().max(maxLength).optional()
  );

const optionalEmail = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.string()
    .trim()
    .email("Enter a valid company email address")
    .toLowerCase()
    .optional()
);

const companyProfileFields = {
  // Company information
  name: z
    .string()
    .trim()
    .min(3, "Company name must contain at least 3 characters")
    .max(100)
    .optional(),

  businessType: z.enum([
    "Manufacturing",
    "Trading",
    "Services",
    "Retail"
  ]).optional(),

  industry: optionalText(100),

  // Legal information
  registrationNumber: optionalText(100),
  taxId: optionalText(100),

  // Company contact information
  companyEmail: optionalEmail,
  companyPhone: optionalText(30),
  website: optionalText(255),
  description: optionalText(1000),
  logoUrl: optionalText(500),

  // Company address
  addressLine1: optionalText(255),
  addressLine2: optionalText(255),
  city: optionalText(100),
  state: optionalText(100),
  postalCode: optionalText(30),
  country: optionalText(100),

  // Company preferences
  timezone: z.string().trim().min(1).max(100).optional(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  employeeCountRange: optionalText(50)
};

// Company registration validation
export const registerTenantSchema = z.object({
  ...companyProfileFields,

  name: z
    .string()
    .trim()
    .min(3, "Company name must contain at least 3 characters")
    .max(100),

  businessType: z.enum([
    "Manufacturing",
    "Trading",
    "Services",
    "Retail"
  ]),

  timezone: z.string().trim().min(1).max(100).default("Asia/Kolkata"),
  currency: z.string().trim().length(3).toUpperCase().default("INR"),

  // ERP modules requested during registration
  moduleCodes: z
    .array(
      z.string()
        .trim()
        .toUpperCase()
        .min(2)
        .max(50)
        .regex(
          /^[A-Z0-9_]+$/,
          "Invalid module code"
        )
    )
    .min(1, "Select at least one ERP module")
    .max(20, "Too many modules selected")
    .refine(
      (codes) => new Set(codes).size === codes.length,
      "Duplicate modules are not allowed"
    )
});

// Company profile update validation
export const updateCompanyProfileSchema = z
  .object(companyProfileFields)
  .refine(
    (data) =>
      Object.values(data).some(
        (value) => value !== undefined
      ),
    {
      message: "Provide at least one company profile field to update"
    }
  );

export type RegisterTenantInput = z.infer<
  typeof registerTenantSchema
>;

export type UpdateCompanyProfileInput = z.infer<
  typeof updateCompanyProfileSchema
>;

// Company module activation validation
export const updateTenantModuleSchema = z.object({
  isEnabled: z.boolean()
});

export type UpdateTenantModuleInput = z.infer<
  typeof updateTenantModuleSchema
>;