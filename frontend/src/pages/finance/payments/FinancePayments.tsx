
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
} from "lucide-react";

import {
  getFinancePayments,
  getFinancePaymentById,
  type FinancePayment,
  type FinancePaymentStatus,
} from "../../../services/financeService";

import "./FinancePayments.css";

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

            {/* HEADER */}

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

            {/* BODY */}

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

              {/* ACCOUNT */}

              <div className="payment-detail-section">
                <h3>Payment Account</h3>

                <p>
                  <strong>{selectedPayment.account.code}</strong>
                  {" - "}
                  {selectedPayment.account.name}
                </p>
              </div>

              {/* JOURNAL */}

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

              {/* NOTES */}

              <div className="payment-detail-section">
                <h3>Notes</h3>
                <p>{selectedPayment.notes || "No notes available."}</p>
              </div>

            </div>

            {/* FOOTER */}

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
