
import dotenv from "dotenv";

dotenv.config();

const requiredVariables = [
  "PORT",
  "DATABASE_URL",
  "JWT_ACCESS_SECRET",
  "RAG_INTERNAL_API_SECRET"
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
}

const ragInternalSecret = process.env.RAG_INTERNAL_API_SECRET!;

if (ragInternalSecret.length < 32) {
  throw new Error(
    "RAG_INTERNAL_API_SECRET must contain at least 32 characters"
  );
}

if (ragInternalSecret === process.env.JWT_ACCESS_SECRET) {
  throw new Error(
    "RAG_INTERNAL_API_SECRET must be different from JWT_ACCESS_SECRET"
  );
}

export const env = {
  PORT: Number(process.env.PORT),
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL: process.env.DATABASE_URL!,
  TENANT_DATABASE_URL_TEMPLATE:
    process.env.TENANT_DATABASE_URL_TEMPLATE || "",
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET!,
  RAG_INTERNAL_API_SECRET: ragInternalSecret,

  // Python FastAPI RAG service
  RAG_SERVICE_URL:
    process.env.RAG_SERVICE_URL || "http://127.0.0.1:8001",

  SUPER_ADMIN_NAME: process.env.SUPER_ADMIN_NAME || "",
  SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || "",
  SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || ""
};
