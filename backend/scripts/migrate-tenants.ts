
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { prisma } from "../src/config/prisma.js";
import { env } from "../src/config/env.js";

const backendRoot = fileURLToPath(new URL("../", import.meta.url));

const prismaCli = path.join(
  backendRoot,
  "node_modules",
  "prisma",
  "build",
  "index.js"
);

interface Tenant {
  id: string;
  name: string;
  databaseName: string;
}

interface MigrationResult {
  tenantName: string;
  databaseName: string;
  success: boolean;
  error?: string;
}

const validateConfiguration = (): void => {
  const template = env.TENANT_DATABASE_URL_TEMPLATE;

  if (!template || !template.includes("{databaseName}")) {
    throw new Error(
      "TENANT_DATABASE_URL_TEMPLATE must contain {databaseName}"
    );
  }
};

const validateDatabaseName = (databaseName: string): void => {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName)) {
    throw new Error(`Invalid tenant database name: ${databaseName}`);
  }
};

const migrateTenant = (
  tenant: Tenant
): Promise<MigrationResult> => {
  return new Promise((resolve) => {
    console.log("\n----------------------------------------");
    console.log(`Tenant: ${tenant.name}`);
    console.log(`Database: ${tenant.databaseName}`);
    console.log("----------------------------------------");

    try {
      validateDatabaseName(tenant.databaseName);
    } catch (error) {
      resolve({
        tenantName: tenant.name,
        databaseName: tenant.databaseName,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      return;
    }

    const childEnv = { ...process.env };

    // Ensure the tenant config uses the selected tenant.
    delete childEnv.TENANT_DATABASE_URL;
    childEnv.TENANT_DATABASE_NAME = tenant.databaseName;

    const child = spawn(
      process.execPath,
      [
        prismaCli,
        "migrate",
        "deploy",
        "--config",
        "prisma.tenant.config.ts"
      ],
      {
        cwd: backendRoot,
        env: childEnv,
        stdio: ["ignore", "pipe", "pipe"]
      }
    );

    let output = "";

    child.stdout.on("data", (data: Buffer) => {
      const message = data.toString();
      output += message;
      process.stdout.write(message);
    });

    child.stderr.on("data", (data: Buffer) => {
      const message = data.toString();
      output += message;
      process.stderr.write(message);
    });

    child.on("error", (error) => {
      resolve({
        tenantName: tenant.name,
        databaseName: tenant.databaseName,
        success: false,
        error: error.message
      });
    });

    child.on("close", (code) => {
      resolve({
        tenantName: tenant.name,
        databaseName: tenant.databaseName,
        success: code === 0,
        error: code === 0
          ? undefined
          : output || `Prisma exited with code ${code}`
      });
    });
  });
};

const main = async (): Promise<void> => {
  const results: MigrationResult[] = [];

  try {
    validateConfiguration();

    if (!path.isAbsolute(prismaCli)) {
      throw new Error("Could not resolve Prisma CLI path");
    }

    console.log("\nNEXORA Tenant Migration Runner");
    console.log("Fetching active tenants...\n");

    const tenants = await prisma.tenant.findMany({
      where: {
        status: "active"
      },
      select: {
        id: true,
        name: true,
        databaseName: true
      },
      orderBy: {
        name: "asc"
      }
    });

    if (tenants.length === 0) {
      console.log("No active tenants found.");
      return;
    }

    console.log(`Found ${tenants.length} active tenant(s).`);

    for (const tenant of tenants) {
      const result = await migrateTenant(tenant);
      results.push(result);
    }

    console.log("\n\n========== MIGRATION SUMMARY ==========");

    for (const result of results) {
      console.log(
        `${result.success ? "SUCCESS" : "FAILED"} | ` +
        `${result.tenantName} | ${result.databaseName}`
      );

      if (result.error) {
        console.error(result.error);
      }
    }

    const failed = results.filter((result) => !result.success);
    const succeeded = results.length - failed.length;

    console.log("\nTotal:", results.length);
    console.log("Succeeded:", succeeded);
    console.log("Failed:", failed.length);

    if (failed.length > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("\nTenant migration runner failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

main();
