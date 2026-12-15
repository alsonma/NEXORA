
import { prisma } from "../../config/prisma.js";
import { seedAccessControl } from "./access.seed.js";

const main = async (): Promise<void> => {
  try {
    await seedAccessControl();
    console.log("Access control seed completed.");
  } catch (error) {
    console.error("Access control seed failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

main();
