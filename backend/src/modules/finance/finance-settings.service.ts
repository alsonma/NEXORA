
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";
import type { UpdateFinanceSettingsInput } from "./finance-settings.validation.js";

const SETTINGS_KEY = "DEFAULT";

export const getFinanceSettings = async (
  tenantDB: PrismaClient
) => {
  const existing = await tenantDB.financeSettings.findUnique({
    where: { key: SETTINGS_KEY }
  });

  if (existing) {
    return existing;
  }

  return tenantDB.financeSettings.create({
    data: { key: SETTINGS_KEY }
  });
};

export const updateFinanceSettings = async (
  tenantDB: PrismaClient,
  input: UpdateFinanceSettingsInput
) => {
  return tenantDB.financeSettings.upsert({
    where: { key: SETTINGS_KEY },
    create: {
      key: SETTINGS_KEY,
      ...input
    },
    update: input
  });
};
