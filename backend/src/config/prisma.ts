
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "./env.js";

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL
});

export const prisma = new PrismaClient({
  adapter
});

export const connectPlatformDB = async (): Promise<void> => {
  try {
    await prisma.$connect();

    // Verify that PostgreSQL is responding.
    await prisma.$queryRaw`SELECT 1`;

    console.log(
      "NEXORA PostgreSQL platform database connected successfully"
    );
  } catch (error) {
    console.error(
      "NEXORA PostgreSQL connection failed:",
      error
    );

    throw error;
  }
};
