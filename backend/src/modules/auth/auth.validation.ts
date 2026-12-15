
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

// Company administrator registration
export const registerAdminSchema = z.object({
  // Administrator account
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .toLowerCase(),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters"),

  // Company information
  companyName: z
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

  industry: optionalText(100),

  // Legal information
  registrationNumber: optionalText(100),
  taxId: optionalText(100),

  // Company contact information
  companyEmail: optionalEmail,
  companyPhone: optionalText(30),
  website: optionalText(255),
  description: optionalText(1000),

  // Company address
  addressLine1: optionalText(255),
  addressLine2: optionalText(255),
  city: optionalText(100),
  state: optionalText(100),
  postalCode: optionalText(30),
  country: optionalText(100),

  // Company preferences
  timezone: z.string().trim().min(1).max(100).default("Asia/Kolkata"),
  currency: z.string().trim().length(3).toUpperCase().default("INR"),
  employeeCountRange: optionalText(50),

  // Selected ERP modules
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

// Login validation
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .toLowerCase(),

  password: z
    .string()
    .min(1, "Password is required"),

  companySlug: z
    .string()
    .trim()
    .min(1, "Company is required")
    .toLowerCase()
    .optional()
});

// Export TypeScript types
export type RegisterAdminInput =
  z.infer<typeof registerAdminSchema>;

export type LoginInput =
  z.infer<typeof loginSchema>;

// Employee invitation
export const createEmployeeInvitationSchema = z.object({
  employeeId: z.string().min(1, "Employee ID is required")
});

// Employee accepts invitation and sets password
export const acceptEmployeeInvitationSchema = z.object({
  token: z.string().min(1, "Invitation token is required"),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
});

// Export invitation types
export type CreateEmployeeInvitationInput =
  z.infer<typeof createEmployeeInvitationSchema>;

export type AcceptEmployeeInvitationInput =
  z.infer<typeof acceptEmployeeInvitationSchema>;
