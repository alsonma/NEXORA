
import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../../../../utils/errorHandler";

import {
  Search,
  RefreshCw,
  Eye,
  X,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
} from "lucide-react";

import {
  getFinancePayments,
  getFinancePaymentById,
  getFinanceAccounts,
  getFinancePaymentMapping,
  createFinancePayment,
  type FinanceAccount,
  type FinancePayment,
  type FinancePaymentStatus,
  type FinancePaymentDirection,
  type FinancePaymentMethod,
} from "../../../services/financeService";

import "./FinancePayments.css";

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getMappedAccountId = (
  method: FinancePaymentMethod,
  mapping: Awaited<ReturnType<typeof getFinancePaymentMapping>>
): string => {
  if (!mapping) return "";

  const accountMap: Record<FinancePaymentMethod, string> = {
    CASH: mapping.cashAccountId,
    BANK_TRANSFER: mapping.bankTransferAccountId,
    UPI: mapping.upiAccountId,
    CHEQUE: mapping.chequeAccountId,
    CARD: mapping.cardAccountId,
    OTHER: mapping.otherAccountId,
  };

  return accountMap[method] ?? "";
};

function FinancePayments() {
  // ==================== STATE ====================

  const [payments, setPayments] = useState<FinancePayment[]>([]);
  const [selectedPayment, setSelectedPayment] =
    useState<FinancePayment | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [directionFilter, setDirectionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");

  const [showViewModal, setShowViewModal] = useState(false);

  // ==================== CREATE PAYMENT STATE ====================

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingPayment, setCreatingPayment] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  const [availableAccounts, setAvailableAccounts] = useState<FinanceAccount[]>([]);
  const [paymentMapping, setPaymentMapping] =
    useState<Awaited<ReturnType<typeof getFinancePaymentMapping>>>(null);

  const [createError, setCreateError] = useState("");
  const [mappingWarning, setMappingWarning] = useState("");

  const initialForm = {
    direction: "RECEIPT" as FinancePaymentDirection,
    method: "CASH" as FinancePaymentMethod,
    paymentDate: getTodayDate(),
    amount: "",
    currency: "INR",
    exchangeRate: "1",
    accountId: "",
    counterpartyName: "",
    reference: "",
    notes: "",
  };

  const [form, setForm] = useState(initialForm);

  // ==================== FORMAT HELPERS ====================

  const formatAmount = (amount: number | string, currency = "INR") =>
    Number(amount).toLocaleString("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN");

  const formatMethod = (method: string) =>
    method.replace(/_/g, " ");

  const statusClass = (status: FinancePaymentStatus) =>
    `payment-status payment-status-${status.toLowerCase()}`;

  // ==================== LOAD PAYMENTS ====================

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getFinancePayments();

      setPayments(response);
    } catch (err) {
      console.error("Failed to load payments:", err);

      setError(
        getErrorMessage(err, "Failed to load finance payments.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  // ==================== CREATE PAYMENT MODAL ====================

  const handleOpenCreateModal = async () => {
    try {
      setCreateError("");
      setMappingWarning("");
      setLoadingAccounts(true);

      const [accountsResult, mappingResult] = await Promise.allSettled([
        getFinanceAccounts({
          accountType: "ASSET",
          status: "ACTIVE",
        }),
        getFinancePaymentMapping(),
      ]);

      if (accountsResult.status === "rejected") {
        throw accountsResult.reason;
      }

      const eligibleAccounts = accountsResult.value.filter(
        (account) =>
          account.status === "ACTIVE" &&
          account.accountType === "ASSET" &&
          (account.accountCategory === "CASH" ||
            account.accountCategory === "BANK")
      );

      setAvailableAccounts(eligibleAccounts);

      let mapping = null;

      if (mappingResult.status === "fulfilled") {
        mapping = mappingResult.value;
        setPaymentMapping(mapping);
      } else {
        setPaymentMapping(null);
        setMappingWarning(
          "Payment Mapping could not be loaded. You can still select an account manually."
        );
      }

      const defaultAccountId = getMappedAccountId("CASH", mapping);

      setForm({
        ...initialForm,
        accountId: eligibleAccounts.some(
          (account) => account.id === defaultAccountId
        )
          ? defaultAccountId
          : "",
      });

      setShowCreateModal(true);
    } catch (err) {
      console.error("Failed to prepare payment form:", err);

      setCreateError(
        getErrorMessage(err, "Unable to load payment accounts.")
      );
    } finally {
      setLoadingAccounts(false);
    }
  };

  const handleMethodChange = (method: FinancePaymentMethod) => {
    const suggestedAccountId = getMappedAccountId(
      method,
      paymentMapping
    );

    const validSuggestedAccount = availableAccounts.some(
      (account) => account.id === suggestedAccountId
    );

    setForm((previous) => ({
      ...previous,
      method,
      accountId: validSuggestedAccount ? suggestedAccountId : "",
    }));
  };

  const handleCreatePayment = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setCreateError("");

    const amount = Number(form.amount);
    const exchangeRate = Number(form.exchangeRate);

    if (!form.paymentDate) {
      setCreateError("Please select a payment date.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setCreateError("Enter a valid amount greater than zero.");
      return;
    }

    if (!form.currency.trim() || form.currency.trim().length !== 3) {
      setCreateError("Enter a valid 3-letter currency code, such as INR.");
      return;
    }

    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      setCreateError("Enter a valid exchange rate greater than zero.");
      return;
    }

    if (!form.accountId) {
      setCreateError("Please select a cash or bank account.");
      return;
    }

    try {
      setCreatingPayment(true);

      await createFinancePayment({
        direction: form.direction,
        method: form.method,
        paymentDate: form.paymentDate,
        amount,
        currency: form.currency.trim().toUpperCase(),
        exchangeRate,
        accountId: form.accountId,
        counterpartyName: form.counterpartyName.trim() || undefined,
        reference: form.reference.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });

      setShowCreateModal(false);
      setForm(initialForm);
      setCreateError("");

      await loadPayments();
    } catch (err) {
      console.error("Failed to create payment:", err);

      setCreateError(
        getErrorMessage(err, "Failed to create finance payment.")
      );
    } finally {
      setCreatingPayment(false);
    }
  };

  // ==================== VIEW PAYMENT DETAILS ====================

  const handleViewPayment = async (paymentId: string) => {
    try {
      setLoadingDetails(true);
      setError("");

      const payment = await getFinancePaymentById(paymentId);

      setSelectedPayment(payment);
      setShowViewModal(true);
    } catch (err) {
      console.error("Failed to load payment details:", err);

      setError(
        getErrorMessage(err, "Failed to load payment details.")
      );
    } finally {
      setLoadingDetails(false);
    }
  };

  // ==================== FILTER PAYMENTS ====================

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        payment.paymentNumber.toLowerCase().includes(searchText) ||
        (payment.counterpartyName ?? "")
          .toLowerCase()
          .includes(searchText) ||
        (payment.reference ?? "")
          .toLowerCase()
          .includes(searchText) ||
        payment.account.name.toLowerCase().includes(searchText) ||
        payment.account.code.toLowerCase().includes(searchText);

      const matchesDirection =
        directionFilter === "ALL" ||
        payment.direction === directionFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        payment.status === statusFilter;

      const matchesMethod =
        methodFilter === "ALL" ||
        payment.method === methodFilter;

      return (
        matchesSearch &&
        matchesDirection &&
        matchesStatus &&
        matchesMethod
      );
    });
  }, [
    payments,
    search,
    directionFilter,
    statusFilter,
    methodFilter,
  ]);

  // ==================== SUMMARY ====================

  const totalReceipts = payments.filter(
    (payment) => payment.direction === "RECEIPT"
  ).length;

  const totalPayments = payments.filter(
    (payment) => payment.direction === "PAYMENT"
  ).length;

  const pendingPayments = payments.filter(
    (payment) => payment.status === "PENDING"
  ).length;

  const completedPayments = payments.filter(
    (payment) => payment.status === "COMPLETED"
  ).length;

  // ==================== RENDER ====================

  return (
    <div className="finance-payments">

      {/* PAGE HEADER */}

      <div className="payment-page-header">
        <div>
          <h1>Payments</h1>
          <p>
            View and monitor financial receipts and payments.
          </p>
        </div>

        <div className="payment-header-actions">
          <button
            type="button"
            className="payment-create-button"
            onClick={() => void handleOpenCreateModal()}
            disabled={loadingAccounts}
          >
            <Plus size={16} />
            {loadingAccounts ? "Loading..." : "Create Payment"}
          </button>

          <button
            type="button"
            className="payment-refresh-button"
            onClick={() => void loadPayments()}
            disabled={loading}
          >
            <RefreshCw size={16} />
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="payment-summary-grid">

        <div className="payment-summary-card">
          <div className="payment-summary-icon payment-icon-total">
            <CreditCard size={20} />
          </div>

          <div>
            <span>Total Transactions</span>
            <strong>{payments.length}</strong>
          </div>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-icon payment-icon-receipt">
            <ArrowDownLeft size={20} />
          </div>

          <div>
            <span>Total Receipts</span>
            <strong>{totalReceipts}</strong>
          </div>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-icon payment-icon-payment">
            <ArrowUpRight size={20} />
          </div>

          <div>
            <span>Total Payments</span>
            <strong>{totalPayments}</strong>
          </div>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-icon payment-icon-pending">
            <RefreshCw size={20} />
          </div>

          <div>
            <span>Pending Transactions</span>
            <strong>{pendingPayments}</strong>
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTERS */}

      <div className="payment-toolbar">

        <div className="payment-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search payment number, party, reference or account..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value)}
        >
          <option value="ALL">All Directions</option>
          <option value="RECEIPT">Receipts</option>
          <option value="PAYMENT">Payments</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
        >
          <option value="ALL">All Methods</option>
          <option value="CASH">Cash</option>
          <option value="BANK_TRANSFER">Bank Transfer</option>
          <option value="CARD">Card</option>
          <option value="CHEQUE">Cheque</option>
          <option value="UPI">UPI</option>
          <option value="OTHER">Other</option>
        </select>

      </div>

      {/* ERROR */}

      {error && (
        <div className="payment-error">
          {error}
        </div>
      )}

      {/* PAYMENT TABLE */}

      <div className="payment-table-container">
        <table className="payment-table">

          <thead>
            <tr>
              <th>Payment Number</th>
              <th>Date</th>
              <th>Direction</th>
              <th>Party</th>
              <th>Account</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Journal</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} className="payment-empty">
                  Loading payments...
                </td>
              </tr>
            ) : filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={10} className="payment-empty">
                  No payments found.
                </td>
              </tr>
            ) : (
              filteredPayments.map((payment) => (
                <tr key={payment.id}>

                  <td className="payment-number">
                    {payment.paymentNumber}
                  </td>

                  <td>{formatDate(payment.paymentDate)}</td>

                  <td>
                    <span
                      className={`payment-direction payment-direction-${payment.direction.toLowerCase()}`}
                    >
                      {payment.direction === "RECEIPT"
                        ? "Receipt"
                        : "Payment"}
                    </span>
                  </td>

                  <td>
                    {payment.counterpartyName || "—"}
                  </td>

                  <td>
                    <div className="payment-account">
                      <strong>{payment.account.code}</strong>
                      <span>{payment.account.name}</span>
                    </div>
                  </td>

                  <td>{formatMethod(payment.method)}</td>

                  <td className="payment-amount">
                    {formatAmount(payment.amount, payment.currency)}
                  </td>

                  <td>
                    <span className={statusClass(payment.status)}>
                      {payment.status}
                    </span>
                  </td>

                  <td>
                    {payment.journalEntry ? (
                      <span className="payment-journal-linked">
                        {payment.journalEntry.entryNumber}
                      </span>
                    ) : (
                      <span className="payment-no-journal">
                        Not posted
                      </span>
                    )}
                  </td>

                  <td>
                    <div className="payment-actions">
                      <button
                        type="button"
                        title="View payment details"
                        onClick={() =>
                          void handleViewPayment(payment.id)
                        }
                        disabled={loadingDetails}
                      >
                        <Eye size={16} />
                      </button>
                    </div>
                  </td>

                </tr>
              ))
            )}
          </tbody>

        </table>
      </div>

      <div className="payment-table-footer">
        Showing {filteredPayments.length} of {payments.length} transactions
        <span>
          {completedPayments} completed
        </span>
      </div>

      {/* ==================== CREATE PAYMENT MODAL ==================== */}

      {showCreateModal && (
        <div
          className="payment-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !creatingPayment) {
              setShowCreateModal(false);
            }
          }}
        >
          <div className="payment-modal payment-create-modal">

            <div className="payment-modal-header">
              <div>
                <h2>Create Payment</h2>
                <p>Enter the transaction details below.</p>
              </div>

              <button
                type="button"
                className="payment-modal-close"
                onClick={() => setShowCreateModal(false)}
                disabled={creatingPayment}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreatePayment}>
              <div className="payment-modal-body">

                {createError && (
                  <div className="payment-error">
                    {createError}
                  </div>
                )}

                {mappingWarning && (
                  <div className="payment-mapping-warning">
                    {mappingWarning}
                  </div>
                )}

                <div className="payment-form-grid">

                  <div className="payment-form-field">
                    <label htmlFor="payment-direction">
                      Transaction Type *
                    </label>

                    <select
                      id="payment-direction"
                      value={form.direction}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          direction: e.target.value as FinancePaymentDirection,
                        }))
                      }
                      required
                    >
                      <option value="RECEIPT">Receipt - Money In</option>
                      <option value="PAYMENT">Payment - Money Out</option>
                    </select>
                  </div>

                  <div className="payment-form-field">
                    <label htmlFor="payment-method">
                      Payment Method *
                    </label>

                    <select
                      id="payment-method"
                      value={form.method}
                      onChange={(e) =>
                        handleMethodChange(
                          e.target.value as FinancePaymentMethod
                        )
                      }
                      required
                    >
                      <option value="CASH">Cash</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="UPI">UPI</option>
                      <option value="CHEQUE">Cheque</option>
                      <option value="CARD">Card</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div className="payment-form-field">
                    <label htmlFor="payment-date">
                      Payment Date *
                    </label>

                    <input
                      id="payment-date"
                      type="date"
                      value={form.paymentDate}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          paymentDate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="payment-form-field">
                    <label htmlFor="payment-amount">
                      Amount *
                    </label>

                    <input
                      id="payment-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Enter amount"
                      value={form.amount}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          amount: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="payment-form-field">
                    <label htmlFor="payment-currency">
                      Currency *
                    </label>

                    <input
                      id="payment-currency"
                      type="text"
                      maxLength={3}
                      placeholder="INR"
                      value={form.currency}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          currency: e.target.value.toUpperCase(),
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="payment-form-field">
                    <label htmlFor="payment-exchange-rate">
                      Exchange Rate *
                    </label>

                    <input
                      id="payment-exchange-rate"
                      type="number"
                      min="0.000001"
                      step="any"
                      value={form.exchangeRate}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          exchangeRate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="payment-form-field payment-form-full">
                    <label htmlFor="payment-account">
                      Cash / Bank Account *
                    </label>

                    <select
                      id="payment-account"
                      value={form.accountId}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          accountId: e.target.value,
                        }))
                      }
                      required
                    >
                      <option value="">Select an account</option>

                      {availableAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.code} - {account.name} (
                          {account.accountCategory})
                        </option>
                      ))}
                    </select>

                    <small>
                      The mapped account is suggested automatically.
                      You can change it for this transaction.
                    </small>

                    {availableAccounts.length === 0 && (
                      <small className="payment-form-hint-error">
                        No active Cash or Bank accounts are available.
                      </small>
                    )}
                  </div>

                  <div className="payment-form-field payment-form-full">
                    <label htmlFor="payment-counterparty">
                      Counterparty Name
                    </label>

                    <input
                      id="payment-counterparty"
                      type="text"
                      placeholder="Customer, vendor or other party"
                      value={form.counterpartyName}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          counterpartyName: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="payment-form-field payment-form-full">
                    <label htmlFor="payment-reference">
                      Reference
                    </label>

                    <input
                      id="payment-reference"
                      type="text"
                      placeholder="Transaction reference or document number"
                      value={form.reference}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          reference: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="payment-form-field payment-form-full">
                    <label htmlFor="payment-notes">
                      Notes
                    </label>

                    <textarea
                      id="payment-notes"
                      rows={3}
                      placeholder="Additional transaction details..."
                      value={form.notes}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          notes: e.target.value,
                        }))
                      }
                    />
                  </div>

                </div>

                <div className="payment-create-info">
                  This transaction will be created as Pending.
                  Accounting journal posting happens when the payment
                  is completed.
                </div>

              </div>

              <div className="payment-modal-footer payment-create-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={creatingPayment}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="payment-submit-button"
                  disabled={
                    creatingPayment ||
                    availableAccounts.length === 0
                  }
                >
                  {creatingPayment ? "Creating..." : "Create Payment"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* ==================== PAYMENT DETAILS MODAL ==================== */}

      {showViewModal && selectedPayment && (
        <div
          className="payment-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowViewModal(false);
              setSelectedPayment(null);
            }
          }}
        >
          <div className="payment-modal">

            <div className="payment-modal-header">
              <div>
                <h2>Payment Details</h2>
                <p>{selectedPayment.paymentNumber}</p>
              </div>

              <button
                type="button"
                className="payment-modal-close"
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedPayment(null);
                }}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="payment-modal-body">

              <div className="payment-details-grid">

                <div>
                  <span>Payment Number</span>
                  <strong>{selectedPayment.paymentNumber}</strong>
                </div>

                <div>
                  <span>Payment Date</span>
                  <strong>
                    {formatDate(selectedPayment.paymentDate)}
                  </strong>
                </div>

                <div>
                  <span>Direction</span>
                  <strong>
                    {selectedPayment.direction}
                  </strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>
                    <span className={statusClass(selectedPayment.status)}>
                      {selectedPayment.status}
                    </span>
                  </strong>
                </div>

                <div>
                  <span>Payment Method</span>
                  <strong>
                    {formatMethod(selectedPayment.method)}
                  </strong>
                </div>

                <div>
                  <span>Amount</span>
                  <strong>
                    {formatAmount(
                      selectedPayment.amount,
                      selectedPayment.currency
                    )}
                  </strong>
                </div>

                <div>
                  <span>Currency</span>
                  <strong>{selectedPayment.currency}</strong>
                </div>

                <div>
                  <span>Exchange Rate</span>
                  <strong>
                    {String(selectedPayment.exchangeRate)}
                  </strong>
                </div>

                <div>
                  <span>Counterparty</span>
                  <strong>
                    {selectedPayment.counterpartyName || "—"}
                  </strong>
                </div>

                <div>
                  <span>Reference</span>
                  <strong>
                    {selectedPayment.reference || "—"}
                  </strong>
                </div>

              </div>

              <div className="payment-detail-section">
                <h3>Payment Account</h3>

                <p>
                  <strong>{selectedPayment.account.code}</strong>
                  {" - "}
                  {selectedPayment.account.name}
                </p>
              </div>

              <div className="payment-detail-section">
                <h3>Accounting Journal</h3>

                {selectedPayment.journalEntry ? (
                  <div className="payment-journal-info">
                    <strong>
                      {selectedPayment.journalEntry.entryNumber}
                    </strong>

                    <span
                      className={`payment-status payment-status-${selectedPayment.journalEntry.status.toLowerCase()}`}
                    >
                      {selectedPayment.journalEntry.status}
                    </span>
                  </div>
                ) : (
                  <p>No journal entry linked to this transaction.</p>
                )}
              </div>

              <div className="payment-detail-section">
                <h3>Notes</h3>
                <p>{selectedPayment.notes || "No notes available."}</p>
              </div>

            </div>

            <div className="payment-modal-footer">
              <button
                type="button"
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedPayment(null);
                }}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default FinancePayments;
