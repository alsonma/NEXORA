
import bcrypt from "bcryptjs";

import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";

const createSuperAdmin = async (): Promise<void> => {
  try {
    if (
      !env.SUPER_ADMIN_NAME ||
      !env.SUPER_ADMIN_EMAIL ||
      !env.SUPER_ADMIN_PASSWORD
    ) {
      throw new Error("Super Admin environment variables are missing");
    }

    const role = await prisma.role.findUnique({
      where: { code: "SUPER_ADMIN" }
    });

    if (!role) {
      throw new Error(
        "SUPER_ADMIN role not found. Run the access-control seed first."
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: env.SUPER_ADMIN_EMAIL }
    });

    if (existingUser) {
      if (existingUser.status !== "active") {
        throw new Error("Existing Super Admin account is not active");
      }

      if (
        existingUser.platformRoleCode &&
        existingUser.platformRoleCode !== "SUPER_ADMIN"
      ) {
        throw new Error("User already has a different platform role");
      }

      if (!existingUser.platformRoleCode) {
        await prisma.user.update({
          where: { id: existingUser.id },
          data: { platformRoleCode: "SUPER_ADMIN" }
        });
      }

      console.log("Existing user assigned Super Admin access.");
      return;
    }

    const passwordHash = await bcrypt.hash(
      env.SUPER_ADMIN_PASSWORD,
      12
    );

    await prisma.user.create({
      data: {
        name: env.SUPER_ADMIN_NAME,
        email: env.SUPER_ADMIN_EMAIL,
        passwordHash,
        status: "active",
        platformRoleCode: "SUPER_ADMIN"
      }
    });

    console.log("Super Admin account created successfully.");
  } finally {
    await prisma.$disconnect();
  }
};

createSuperAdmin().catch((error) => {
  console.error("Super Admin bootstrap failed:", error);
  process.exitCode = 1;
});
