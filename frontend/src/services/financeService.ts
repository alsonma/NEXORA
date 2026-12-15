import api from "./api";

// ==================== DASHBOARD ====================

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

// ==================== ACCOUNTS ====================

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

// ==================== JOURNAL ENTRIES ====================


 // ==================== FISCAL YEARS ====================
 export interface FinanceFiscalYearInput {
  name: string;
  startDate: string;
  endDate: string;
}

interface FinanceFiscalYearResponse {
  success: boolean;
  message: string;
  data: FinanceFiscalYear;
}

export const createFinanceFiscalYear = async (
  input: FinanceFiscalYearInput
): Promise<FinanceFiscalYear> => {
  const response = await api.post<FinanceFiscalYearResponse>(
    "/finance/fiscal-years",
    input
  );

  return response.data.data;
};

export interface FinanceFiscalYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: "OPEN" | "CLOSED";
}

interface FinanceFiscalYearsResponse {
  success: boolean;
  message: string;
  data: FinanceFiscalYear[];
}

export const getFinanceFiscalYears = async (): Promise<FinanceFiscalYear[]> => {
  const response = await api.get<FinanceFiscalYearsResponse>(
    "/finance/fiscal-years"
  );

  return response.data.data;
};


export type FinanceJournalStatus =
  | "DRAFT"
  | "POSTED"
  | "REVERSED";

export interface FinanceJournalFiscalYear {
  id: string;
  name: string;
  startDate?: string;
  endDate?: string;
  status?: "OPEN" | "CLOSED";
}

export interface FinanceJournalAccount {
  id: string;
  code: string;
  name: string;
  accountType?: FinanceAccountType;
}

export interface FinanceJournalLine {
  id: string;
  journalEntryId?: string;
  accountId: string;
  description: string | null;
  debit: number | string;
  credit: number | string;
  account: FinanceJournalAccount;
}

export interface FinanceJournalEntry {
  id: string;
  entryNumber: string;
  entryDate: string;
  description: string | null;
  reference: string | null;
  currency: string;
  exchangeRate: number | string;
  baseCurrency: string;
  status: FinanceJournalStatus;
  fiscalYearId: string;
  fiscalYear: FinanceJournalFiscalYear;
  lines: FinanceJournalLine[];
  createdByUserId: string | null;
  postedByUserId: string | null;
  postedAt: string | null;
  reversedFromId: string | null;
  reversalEntry?: {
    id: string;
    entryNumber: string;
  } | null;
  reversedFrom?: FinanceJournalEntry | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface FinanceJournalLineInput {
  accountId: string;
  description?: string | null;
  debit: number;
  credit: number;
}

export interface CreateFinanceJournalInput {
  entryDate: string;
  description?: string | null;
  reference?: string | null;
  currency?: string;
  exchangeRate?: number;
  fiscalYearId: string;
  lines: FinanceJournalLineInput[];
}

export type UpdateFinanceJournalInput =
  Partial<CreateFinanceJournalInput>;

export interface ReverseFinanceJournalInput {
  reversalDate: string;
  reversalFiscalYearId: string;
}

interface FinanceJournalsResponse {
  success: boolean;
  message: string;
  data: FinanceJournalEntry[];
}

interface FinanceJournalResponse {
  success: boolean;
  message: string;
  data: FinanceJournalEntry;
}

export const getFinanceJournals = async (): Promise<FinanceJournalEntry[]> => {
  const response = await api.get<FinanceJournalsResponse>(
    "/finance/journals"
  );

  return response.data.data;
};

export const getFinanceJournalById = async (
  journalId: string
): Promise<FinanceJournalEntry> => {
  const response = await api.get<FinanceJournalResponse>(
    `/finance/journals/${journalId}`
  );

  return response.data.data;
};

export const createFinanceJournal = async (
  input: CreateFinanceJournalInput
): Promise<FinanceJournalEntry> => {
  const response = await api.post<FinanceJournalResponse>(
    "/finance/journals",
    input
  );

  return response.data.data;
};

export const updateFinanceJournal = async (
  journalId: string,
  input: UpdateFinanceJournalInput
): Promise<FinanceJournalEntry> => {
  const response = await api.patch<FinanceJournalResponse>(
    `/finance/journals/${journalId}`,
    input
  );

  return response.data.data;
};

export const postFinanceJournal = async (
  journalId: string
): Promise<FinanceJournalEntry> => {
  const response = await api.post<FinanceJournalResponse>(
    `/finance/journals/${journalId}/post`
  );

  return response.data.data;
};

export const reverseFinanceJournal = async (
  journalId: string,
  input: ReverseFinanceJournalInput
): Promise<FinanceJournalEntry> => {
  const response = await api.post<FinanceJournalResponse>(
    `/finance/journals/${journalId}/reverse`,
    input
  );

  return response.data.data;
};
