
import "dotenv/config";

import { defineConfig, env } from "prisma/config";

const tenantDatabaseUrl =
  process.env.TENANT_DATABASE_URL ??
  env("TENANT_DATABASE_URL_TEMPLATE").replace(
    "{databaseName}",
    process.env.TENANT_DATABASE_NAME ??
      "nexora_nexora_test_company"
  );

export default defineConfig({
  schema: "prisma/tenant/schema.prisma",

  migrations: {
    path: "prisma/tenant/migrations"
  },

  datasource: {
    url: tenantDatabaseUrl
  }
});
