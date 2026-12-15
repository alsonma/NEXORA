
import type { PrismaClient } from "../../../generated/tenant-prisma/client.js";

export const getEmployeeModel = (connection: PrismaClient) => {
  return connection.employee;
};

export const getEmployeeSequenceModel = (connection: PrismaClient) => {
  return connection.employeeSequence;
};
