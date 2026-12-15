
import api from "./api";
import {
  getFinanceAccounts,
  type FinanceAccount,
} from "./financeService";

export type { FinanceAccount };

export interface PayrollAccountMapping {
  key: string;
  salaryExpenseAccountId: string;
  allowancesExpenseAccountId: string;
  salaryPayableAccountId: string;
  pfPayableAccountId: string;
  professionalTaxPayableAccountId: string;
  otherDeductionsPayableAccountId: string;

  salaryExpenseAccount: FinanceAccount;
  allowancesExpenseAccount: FinanceAccount;
  salaryPayableAccount: FinanceAccount;
  pfPayableAccount: FinanceAccount;
  professionalTaxPayableAccount: FinanceAccount;
  otherDeductionsPayableAccount: FinanceAccount;
}

export type PayrollAccountMappingInput = Pick<
  PayrollAccountMapping,
  | "salaryExpenseAccountId"
  | "allowancesExpenseAccountId"
  | "salaryPayableAccountId"
  | "pfPayableAccountId"
  | "professionalTaxPayableAccountId"
  | "otherDeductionsPayableAccountId"
>;

interface PayrollMappingResponse {
  success: boolean;
  message: string;
  data: PayrollAccountMapping | null;
}

export const getPayrollAccountMapping =
  async (): Promise<PayrollAccountMapping | null> => {
    const response = await api.get<PayrollMappingResponse>(
      "/payroll/account-mapping"
    );

    return response.data.data;
  };

export const savePayrollAccountMapping = async (
  data: PayrollAccountMappingInput
): Promise<PayrollAccountMapping> => {
  const response = await api.put<PayrollMappingResponse>(
    "/payroll/account-mapping",
    data
  );

  if (!response.data.data) {
    throw new Error("Payroll account mapping was not returned.");
  }

  return response.data.data;
};

export const getPayrollFinanceAccounts = async (): Promise<
  FinanceAccount[]
> => {
  return getFinanceAccounts({ status: "ACTIVE" });
};
