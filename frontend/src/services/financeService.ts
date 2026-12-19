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


// ==================== PAYMENTS ====================

export type FinancePaymentDirection = "RECEIPT" | "PAYMENT";

export type FinancePaymentMethod =
  | "CASH"
  | "BANK_TRANSFER"
  | "CARD"
  | "CHEQUE"
  | "UPI"
  | "OTHER";

export type FinancePaymentStatus =
  | "PENDING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export interface FinancePayment {
  id: string;
  paymentNumber: string;
  direction: FinancePaymentDirection;
  method: FinancePaymentMethod;
  status: FinancePaymentStatus;
  paymentDate: string;
  amount: number | string;
  currency: string;
  exchangeRate: number | string;
  accountId: string;
  account: {
    id: string;
    code: string;
    name: string;
    accountType?: FinanceAccountType;
    accountCategory?: FinanceAccountCategory;
  };
  counterpartyName: string | null;
  reference: string | null;
  notes: string | null;
  journalEntryId: string | null;
  journalEntry: {
    id: string;
    entryNumber: string;
    status: FinanceJournalStatus;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface FinancePaymentFilters {
  direction?: FinancePaymentDirection;
  method?: FinancePaymentMethod;
  status?: FinancePaymentStatus;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateFinancePaymentInput {
  direction: FinancePaymentDirection;
  method: FinancePaymentMethod;
  paymentDate: string;
  amount: number;
  currency?: string;
  exchangeRate?: number;
  accountId: string;
  counterpartyName?: string;
  reference?: string;
  notes?: string;
}

interface FinancePaymentsResponse {
  success: boolean;
  message: string;
  data: FinancePayment[];
}

interface FinancePaymentResponse {
  success: boolean;
  message: string;
  data: FinancePayment;
}

export const getFinancePayments = async (
  filters?: FinancePaymentFilters
): Promise<FinancePayment[]> => {
  const response = await api.get<FinancePaymentsResponse>(
    "/finance/payments",
    { params: filters }
  );

  return response.data.data;
};

export const getFinancePaymentById = async (
  paymentId: string
): Promise<FinancePayment> => {
  const response = await api.get<FinancePaymentResponse>(
    `/finance/payments/${paymentId}`
  );

  return response.data.data;
};

export const createFinancePayment = async (
  input: CreateFinancePaymentInput
): Promise<FinancePayment> => {
  const response = await api.post<FinancePaymentResponse>(
    "/finance/payments",
    input
  );

  return response.data.data;
};

export const completeFinancePayment = async (
  paymentId: string,
  counterpartyAccountId: string
): Promise<FinancePayment> => {
  const response = await api.post<FinancePaymentResponse>(
    `/finance/payments/${paymentId}/complete`,
    { counterpartyAccountId }
  );

  return response.data.data;
};

export const cancelFinancePayment = async (
  paymentId: string
): Promise<FinancePayment> => {
  const response = await api.post<FinancePaymentResponse>(
    `/finance/payments/${paymentId}/cancel`
  );

  return response.data.data;
};

export const failFinancePayment = async (
  paymentId: string
): Promise<FinancePayment> => {
  const response = await api.post<FinancePaymentResponse>(
    `/finance/payments/${paymentId}/fail`
  );

  return response.data.data;
};


// ==================== PAYMENT MAPPING ====================

export interface FinancePaymentMapping {
  cashAccountId: string;
  bankTransferAccountId: string;
  upiAccountId: string;
  chequeAccountId: string;
  cardAccountId: string;
  otherAccountId: string;

  cashAccount: FinanceAccount;
  bankTransferAccount: FinanceAccount;
  upiAccount: FinanceAccount;
  chequeAccount: FinanceAccount;
  cardAccount: FinanceAccount;
  otherAccount: FinanceAccount;
}

export type FinancePaymentMappingInput = Pick<
  FinancePaymentMapping,
  | "cashAccountId"
  | "bankTransferAccountId"
  | "upiAccountId"
  | "chequeAccountId"
  | "cardAccountId"
  | "otherAccountId"
>;

interface FinancePaymentMappingResponse {
  success: boolean;
  message: string;
  data: FinancePaymentMapping | null;
}

export const getFinancePaymentMapping =
  async (): Promise<FinancePaymentMapping | null> => {
    const response = await api.get<FinancePaymentMappingResponse>(
      "/finance/payment-mapping"
    );

    return response.data.data;
  };

export const saveFinancePaymentMapping = async (
  input: FinancePaymentMappingInput
): Promise<FinancePaymentMapping> => {
  const response = await api.put<FinancePaymentMappingResponse>(
    "/finance/payment-mapping",
    input
  );

  if (!response.data.data) {
    throw new Error("Payment mapping was not returned by the server.");
  }

  return response.data.data;
};


// ==================== FINANCE REPORTS ====================

export interface FinanceTrialBalanceAccount {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: FinanceAccountType;
  accountCategory: FinanceAccountCategory;
  accountStatus: FinanceAccountStatus;
  totalDebit: number;
  totalCredit: number;
  closingDebit: number;
  closingCredit: number;
}

export interface FinanceTrialBalanceData {
  asOfDate: string;
  currency: {
    code: string;
    symbol: string;
  };
  accounts: FinanceTrialBalanceAccount[];
  totals: {
    debit: number;
    credit: number;
    difference: number;
    isBalanced: boolean;
  };
}

interface FinanceTrialBalanceResponse {
  success: boolean;
  message: string;
  data: FinanceTrialBalanceData;
}

export const getFinanceTrialBalance = async (
  asOfDate: string
): Promise<FinanceTrialBalanceData> => {
  const response = await api.get<FinanceTrialBalanceResponse>(
    "/finance/reports/trial-balance",
    {
      params: { asOfDate }
    }
  );

  return response.data.data;
};
