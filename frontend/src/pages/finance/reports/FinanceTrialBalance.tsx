
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  FileText,
} from "lucide-react";

import { getErrorMessage } from "../../../../utils/errorHandler";

import {
  getFinanceTrialBalance,
  type FinanceTrialBalanceData,
  type FinanceAccountType,
} from "../../../services/financeService";

import "./FinanceTrialBalance.css";

function FinanceTrialBalance() {
  // ==================== DATE HELPERS ====================

  const getTodayDate = () => {
    const today = new Date();

    const localDate = new Date(
      today.getTime() - today.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 10);
  };

  // ==================== STATE ====================

  const [asOfDate, setAsOfDate] = useState(getTodayDate());

  const [report, setReport] =
    useState<FinanceTrialBalanceData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [accountTypeFilter, setAccountTypeFilter] =
    useState("ALL");

  // ==================== FORMAT HELPERS ====================

  const formatAmount = (amount: number) => {
    return amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatCurrency = (amount: number) => {
    const symbol = report?.currency.symbol ?? "₹";

    return `${symbol} ${formatAmount(amount)}`;
  };

  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ==================== LOAD REPORT ====================

  const loadReport = useCallback(async () => {
    if (!asOfDate) {
      setError("Please select a report date.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getFinanceTrialBalance(asOfDate);

      setReport(response);
    } catch (err) {
      console.error("Failed to load Trial Balance:", err);

      setError(
        getErrorMessage(err, "Failed to load Trial Balance.")
      );

      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [asOfDate]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  // ==================== FILTER ACCOUNTS ====================

  const filteredAccounts = useMemo(() => {
    if (!report) return [];

    const searchText = search.trim().toLowerCase();

    return report.accounts.filter((account) => {
      const matchesSearch =
        account.accountCode.toLowerCase().includes(searchText) ||
        account.accountName.toLowerCase().includes(searchText);

      const matchesType =
        accountTypeFilter === "ALL" ||
        account.accountType === accountTypeFilter;

      return matchesSearch && matchesType;
    });
  }, [report, search, accountTypeFilter]);

  // ==================== ACCOUNT TYPE LABEL ====================

  const getAccountTypeClass = (type: FinanceAccountType) => {
    return `trial-balance-type trial-balance-type-${type.toLowerCase()}`;
  };

  // ==================== RENDER ====================

  return (
    <div className="finance-trial-balance">

      {/* PAGE HEADER */}

      <div className="trial-balance-header">
        <div>
          <h1>Trial Balance</h1>
          <p>
            Review account-wise debit and credit balances as of a
            selected date.
          </p>
        </div>

        <button
          type="button"
          className="trial-balance-refresh-button"
          onClick={() => void loadReport()}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "trial-balance-spinning" : ""}
          />
          Refresh
        </button>
      </div>

      {/* DATE FILTER */}

      <div className="trial-balance-toolbar">
        <div className="trial-balance-date-filter">
          <CalendarDays size={18} />

          <label htmlFor="trial-balance-date">
            As of Date
          </label>

          <input
            id="trial-balance-date"
            type="date"
            value={asOfDate}
            max={getTodayDate()}
            onChange={(e) => setAsOfDate(e.target.value)}
          />
        </div>

        <div className="trial-balance-currency">
          Currency: <strong>{report?.currency.code ?? "INR"}</strong>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="trial-balance-error">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="trial-balance-summary-grid">

        <div className="trial-balance-summary-card">
          <div className="trial-balance-summary-icon debit-icon">
            <FileText size={20} />
          </div>

          <div>
            <span>Total Closing Debit</span>
            <strong>
              {loading
                ? "Loading..."
                : formatCurrency(report?.totals.debit ?? 0)}
            </strong>
          </div>
        </div>

        <div className="trial-balance-summary-card">
          <div className="trial-balance-summary-icon credit-icon">
            <FileText size={20} />
          </div>

          <div>
            <span>Total Closing Credit</span>
            <strong>
              {loading
                ? "Loading..."
                : formatCurrency(report?.totals.credit ?? 0)}
            </strong>
          </div>
        </div>

        <div className="trial-balance-summary-card">
          <div className="trial-balance-summary-icon difference-icon">
            <AlertTriangle size={20} />
          </div>

          <div>
            <span>Difference</span>
            <strong>
              {loading
                ? "Loading..."
                : formatCurrency(report?.totals.difference ?? 0)}
            </strong>
          </div>
        </div>

        <div className="trial-balance-summary-card">
          <div className="trial-balance-summary-icon status-icon">
            {report?.totals.isBalanced ? (
              <CheckCircle2 size={20} />
            ) : (
              <AlertTriangle size={20} />
            )}
          </div>

          <div>
            <span>Balance Status</span>

            <strong>
              {loading
                ? "Loading..."
                : report?.totals.isBalanced
                  ? "Balanced"
                  : "Not Balanced"}
            </strong>
          </div>
        </div>

      </div>

      {/* BALANCE STATUS */}

      {!loading && report && (
        <div
          className={`trial-balance-status-banner ${
            report.totals.isBalanced
              ? "trial-balance-status-success"
              : "trial-balance-status-warning"
          }`}
        >
          {report.totals.isBalanced ? (
            <CheckCircle2 size={19} />
          ) : (
            <AlertTriangle size={19} />
          )}

          <span>
            {report.totals.isBalanced
              ? "Your Trial Balance is balanced. Total debit equals total credit."
              : "Your Trial Balance has a difference. Please review the journal entries."}
          </span>
        </div>
      )}

      {/* SEARCH AND FILTERS */}

      <div className="trial-balance-table-toolbar">

        <div className="trial-balance-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search account code or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={accountTypeFilter}
          onChange={(e) => setAccountTypeFilter(e.target.value)}
        >
          <option value="ALL">All Account Types</option>
          <option value="ASSET">Assets</option>
          <option value="LIABILITY">Liabilities</option>
          <option value="EQUITY">Equity</option>
          <option value="INCOME">Income</option>
          <option value="EXPENSE">Expenses</option>
        </select>

      </div>

      {/* TRIAL BALANCE TABLE */}

      <div className="trial-balance-table-container">

        <table className="trial-balance-table">

          <thead>
            <tr>
              <th>Account Code</th>
              <th>Account Name</th>
              <th>Account Type</th>
              <th>Total Debit</th>
              <th>Total Credit</th>
              <th>Closing Debit</th>
              <th>Closing Credit</th>
            </tr>
          </thead>

          <tbody>

            {loading ? (
              <tr>
                <td colSpan={7} className="trial-balance-empty">
                  Loading Trial Balance...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={7} className="trial-balance-empty">
                  Unable to load Trial Balance.
                </td>
              </tr>
            ) : filteredAccounts.length === 0 ? (
              <tr>
                <td colSpan={7} className="trial-balance-empty">
                  No accounts found.
                </td>
              </tr>
            ) : (
              filteredAccounts.map((account) => (
                <tr key={account.accountId}>

                  <td className="trial-balance-account-code">
                    {account.accountCode}
                  </td>

                  <td className="trial-balance-account-name">
                    {account.accountName}
                  </td>

                  <td>
                    <span
                      className={getAccountTypeClass(
                        account.accountType
                      )}
                    >
                      {account.accountType}
                    </span>
                  </td>

                  <td className="trial-balance-amount">
                    {formatAmount(account.totalDebit)}
                  </td>

                  <td className="trial-balance-amount">
                    {formatAmount(account.totalCredit)}
                  </td>

                  <td className="trial-balance-amount trial-balance-debit">
                    {account.closingDebit > 0
                      ? formatAmount(account.closingDebit)
                      : "—"}
                  </td>

                  <td className="trial-balance-amount trial-balance-credit">
                    {account.closingCredit > 0
                      ? formatAmount(account.closingCredit)
                      : "—"}
                  </td>

                </tr>
              ))
            )}

          </tbody>

          {!loading && report && (
            <tfoot>
              <tr>
                <th colSpan={3}>Total Closing Balance</th>

                <th>—</th>
                <th>—</th>

                <th>
                  {formatAmount(report.totals.debit)}
                </th>

                <th>
                  {formatAmount(report.totals.credit)}
                </th>
              </tr>
            </tfoot>
          )}

        </table>

      </div>

      {/* FOOTER */}

      <div className="trial-balance-footer">
        <span>
          Showing {filteredAccounts.length} of{" "}
          {report?.accounts.length ?? 0} accounts
        </span>

        {report && (
          <span>
            Report date: {formatDate(asOfDate)}
          </span>
        )}
      </div>

    </div>
  );
}

export default FinanceTrialBalance;
