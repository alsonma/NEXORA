
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/tenant-prisma/client.js";

import { env } from "./env.js";

const tenantConnections = new Map<string, PrismaClient>();

const pendingConnections = new Map<
  string,
  Promise<PrismaClient>
>();

const createTenantClient = async (
  databaseName: string
): Promise<PrismaClient> => {
  // Prevent unsafe database names.
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName)) {
    throw new Error("Invalid tenant database name");
  }

  const template = env.TENANT_DATABASE_URL_TEMPLATE;

  if (!template || !template.includes("{databaseName}")) {
    throw new Error(
      "TENANT_DATABASE_URL_TEMPLATE must contain {databaseName}"
    );
  }

  const connectionString = template.replace(
    "{databaseName}",
    databaseName
  );

  const adapter = new PrismaPg({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5000
  });

  const client = new PrismaClient({
    adapter
  });

  try {
    await client.$connect();
    await client.$queryRaw`SELECT 1`;

    console.log(
      `Connected to tenant PostgreSQL database: ${databaseName}`
    );

    return client;
  } catch (error) {
    await client.$disconnect();

    console.error(
      `Tenant database connection failed: ${databaseName}`,
      error
    );

    throw error;
  }
};

// Get an existing tenant connection or create a new one.
export const getTenantDB = async (
  databaseName: string
): Promise<PrismaClient> => {
  const existingConnection = tenantConnections.get(databaseName);

  if (existingConnection) {
    return existingConnection;
  }

  const pendingConnection = pendingConnections.get(databaseName);

  if (pendingConnection) {
    return pendingConnection;
  }

  const connectionPromise = createTenantClient(databaseName)
    .then((client) => {
      tenantConnections.set(databaseName, client);
      return client;
    })
    .finally(() => {
      pendingConnections.delete(databaseName);
    });

  pendingConnections.set(databaseName, connectionPromise);

  return connectionPromise;
};

// Close all tenant database connections during shutdown.
export const closeTenantDBConnections = async (): Promise<void> => {
  const clients = Array.from(tenantConnections.values());

  await Promise.all(
    clients.map((client) => client.$disconnect())
  );

  tenantConnections.clear();
  pendingConnections.clear();

  console.log("All tenant database connections closed");
};
