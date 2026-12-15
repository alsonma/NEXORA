
import api from "./api";

export interface FinanceDashboardStats {
  totalAssets: number;
  totalLiabilities: number;
  totalIncome: number;
  totalExpenses: number;
}

export interface FinanceRecentTransaction {
  id: string;
  entryNumber: string;
  entryDate: string;
  description: string | null;
  reference: string | null;
  currency: string;
  status: string;
  totalAmount: number;
}

export interface FinanceDashboardData {
  currency: {
    code: string;
    symbol: string;
  };
  stats: FinanceDashboardStats;
  recentTransactions: FinanceRecentTransaction[];
}

export interface FinanceDashboardResponse {
  success: boolean;
  message: string;
  data: FinanceDashboardData;
}

export const getFinanceDashboard = async (): Promise<FinanceDashboardData> => {
  const response = await api.get<FinanceDashboardResponse>(
    "/finance/dashboard"
  );

  return response.data.data;
};

export type FinanceAccountType =
  | "ASSET"
  | "LIABILITY"
  | "EQUITY"
  | "INCOME"
  | "EXPENSE";

export type FinanceAccountCategory =
  | "CASH"
  | "BANK"
  | "RECEIVABLE"
  | "OTHER";

export type FinanceAccountStatus = "ACTIVE" | "INACTIVE";

export interface FinanceAccountParent {
  id: string;
  code: string;
  name: string;
}

export interface FinanceAccount {
  id: string;
  code: string;
  name: string;
  description: string | null;
  accountType: FinanceAccountType;
  accountCategory: FinanceAccountCategory;
  status: FinanceAccountStatus;
  parentAccountId: string | null;
  parentAccount: FinanceAccountParent | null;
  isSystemAccount?: boolean;
  _count?: {
    childAccounts: number;
    journalLines: number;
  };
}

export interface FinanceAccountInput {
  code: string;
  name: string;
  description?: string | null;
  accountType: FinanceAccountType;
  accountCategory: FinanceAccountCategory;
  parentAccountId?: string | null;
}

interface FinanceAccountsResponse {
  success: boolean;
  message: string;
  data: FinanceAccount[];
}

interface FinanceAccountResponse {
  success: boolean;
  message: string;
  data: FinanceAccount;
}

export const getFinanceAccounts = async (
  filters?: {
    search?: string;
    accountType?: FinanceAccountType;
    status?: FinanceAccountStatus;
  }
): Promise<FinanceAccount[]> => {
  const response = await api.get<FinanceAccountsResponse>(
    "/finance/accounts",
    { params: filters }
  );

  return response.data.data;
};

export const createFinanceAccount = async (
  input: FinanceAccountInput
): Promise<FinanceAccount> => {
  const response = await api.post<FinanceAccountResponse>(
    "/finance/accounts",
    input
  );

  return response.data.data;
};

export const updateFinanceAccount = async (
  accountId: string,
  input: Partial<FinanceAccountInput> & {
    status?: FinanceAccountStatus;
  }
): Promise<FinanceAccount> => {
  const response = await api.patch<FinanceAccountResponse>(
    `/finance/accounts/${accountId}`,
    input
  );

  return response.data.data;
};
