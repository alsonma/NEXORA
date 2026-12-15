
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Wallet,
  Clock,
  CheckCircle,
  Search,
  Plus,
  Eye,
  Users,
  CalendarDays,
  RefreshCw,
  CreditCard,
} from "lucide-react";
import api from "../../services/api.ts";
import {
  getFinanceAccounts,
  type FinanceAccount,
} from "../../services/financeService.ts";
import "./Payroll.css";

type PayrollRunStatus =
  | "DRAFT"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "PROCESSED";

type PaymentStatus = "PAID" | "PENDING";
type PayrollStatus = "PAID" | "PENDING" | "PROCESSING";

type PaymentMethod =
  | "CASH"
  | "BANK_TRANSFER"
  | "CARD"
  | "CHEQUE"
  | "UPI"
  | "OTHER";

interface PayrollItem {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentName: string;
  designationName: string;
  basicSalary: number | string;
  hra: number | string;
  transportAllowance: number | string;
  otherAllowances: number | string;
  grossSalary: number | string;
  pf: number | string;
  professionalTax: number | string;
  otherDeductions: number | string;
  totalDeductions: number | string;
  netSalary: number | string;
  paymentStatus: PaymentStatus;
  paidAt: string | null;
}

interface PayrollRun {
  id: string;
  month: number;
  year: number;
  status: PayrollRunStatus;
  employeeCount: number;
  totalGrossSalary: number | string;
  totalDeductions: number | string;
  totalNetSalary: number | string;
  generatedAt: string;
  items: PayrollItem[];
}

interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  month: string;
  year: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  grossSalary: number;
  netSalary: number;
  status: PayrollStatus;
  runStatus: PayrollRunStatus;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const toNumber = (value: number | string) => Number(value) || 0;

const getMonthName = (month: number) =>
  new Date(2000, month - 1).toLocaleString("en-IN", {
    month: "long",
  });

const getLocalDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function Payroll() {
  const navigate = useNavigate();

  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedRecord, setSelectedRecord] =
    useState<PayrollRecord | null>(null);

  // Disbursement state
  const [paymentRecord, setPaymentRecord] =
    useState<PayrollRecord | null>(null);

  const [paymentAccounts, setPaymentAccounts] =
    useState<FinanceAccount[]>([]);

  const [accountId, setAccountId] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("BANK_TRANSFER");

  const [paymentDate, setPaymentDate] = useState(getLocalDate);
  const [paymentNotes, setPaymentNotes] = useState("");

  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const fetchPayroll = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<{
        success: boolean;
        data: PayrollRun[];
      }>("/payroll/runs");

      const payrollRuns = response.data.data ?? [];

      setRuns(payrollRuns);

      const formattedRecords: PayrollRecord[] =
        payrollRuns.flatMap((run) =>
          (run.items ?? []).map((item) => {
            const basicSalary = toNumber(item.basicSalary);
            const hra = toNumber(item.hra);
            const transportAllowance = toNumber(
              item.transportAllowance
            );
            const otherAllowances = toNumber(item.otherAllowances);

            const paymentStatus: PayrollStatus =
              run.status !== "PROCESSED"
                ? "PROCESSING"
                : item.paymentStatus;

            return {
              id: item.id,
              employeeId: item.employeeNumber,
              employeeName: item.employeeName,
              department: item.departmentName || "Unassigned",
              designation: item.designationName || "Unassigned",

              month: getMonthName(run.month),
              year: run.year,

              basicSalary,
              allowances: hra + transportAllowance + otherAllowances,
              deductions: toNumber(item.totalDeductions),
              grossSalary: toNumber(item.grossSalary),
              netSalary: toNumber(item.netSalary),

              status: paymentStatus,
              runStatus: run.status,
            };
          })
        );

      setRecords(formattedRecords);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load payroll records. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPayroll();
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        record.employeeName.toLowerCase().includes(searchValue) ||
        record.employeeId.toLowerCase().includes(searchValue) ||
        record.department.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" || record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  const totalPayroll = records.reduce(
    (total, record) => total + record.netSalary,
    0
  );

  const paidAmount = records
    .filter((record) => record.status === "PAID")
    .reduce((total, record) => total + record.netSalary, 0);

  const pendingAmount = records
    .filter((record) => record.status !== "PAID")
    .reduce((total, record) => total + record.netSalary, 0);

  const paidCount = records.filter(
    (record) => record.status === "PAID"
  ).length;

  const latestRun = runs[0];

  const openDisbursement = async (record: PayrollRecord) => {
    setPaymentRecord(record);
    setPaymentError("");
    setAccountId("");
    setPaymentMethod("BANK_TRANSFER");
    setPaymentDate(getLocalDate());
    setPaymentNotes("");
    setPaymentAccounts([]);

    try {
      setLoadingAccounts(true);

      const accounts = await getFinanceAccounts({
        accountType: "ASSET",
        status: "ACTIVE",
      });

      const eligibleAccounts = accounts.filter(
        (account) =>
          account.status === "ACTIVE" &&
          account.accountType === "ASSET" &&
          (account.accountCategory === "CASH" ||
            account.accountCategory === "BANK")
      );

      setPaymentAccounts(eligibleAccounts);

      if (eligibleAccounts.length === 0) {
        setPaymentError(
          "No active Cash or Bank accounts are available. Create one in Chart of Accounts first."
        );
      }
    } catch (err: any) {
      setPaymentError(
        err.response?.data?.message ||
          "Unable to load Cash and Bank accounts."
      );
    } finally {
      setLoadingAccounts(false);
    }
  };

  const closeDisbursement = () => {
    if (submittingPayment) return;

    setPaymentRecord(null);
    setPaymentError("");
  };

  const handleDisbursement = async () => {
    if (!paymentRecord) return;

    if (!accountId) {
      setPaymentError("Please select a Cash or Bank account.");
      return;
    }

    if (!paymentDate) {
      setPaymentError("Please select a payment date.");
      return;
    }

    try {
      setSubmittingPayment(true);
      setPaymentError("");

      await api.post("/payroll/items/disburse", {
        payrollItemId: paymentRecord.id,
        accountId,
        method: paymentMethod,
        paymentDate,
        notes: paymentNotes.trim() || undefined,
      });

      setPaymentRecord(null);

      await fetchPayroll();
    } catch (err: any) {
      setPaymentError(
        err.response?.data?.message ||
          "Unable to complete payroll disbursement."
      );
    } finally {
      setSubmittingPayment(false);
    }
  };

  return (
    <div className="payroll-page">
      <div className="payroll-header">
        <div className="payroll-heading">
          <button
            className="payroll-back-button"
            onClick={() => navigate("/dashboard")}
            title="Back to Dashboard"
          >
            <ArrowLeft size={18} />
          </button>

          <div>
            <h1>Payroll Management</h1>
            <p>Manage employee salaries and monthly payroll.</p>
          </div>
        </div>

        <button
          className="generate-payroll-button"
          onClick={() => navigate("/payroll/generate")}
        >
          <Plus size={18} />
          Create Payroll
        </button>
      </div>

      <div className="payroll-action-buttons">
        <button
          className="salary-structures-link"
          onClick={() => navigate("/payroll/salary-structures")}
        >
          <Wallet size={18} />
          Salary Structures
        </button>

        <button
          onClick={() => navigate("/payroll/generate")}
          className="generate-payroll-btn"
        >
          Generate Payroll
        </button>

        <button
          className="payroll-processing-btn"
          onClick={() => navigate("/payroll/processing")}
        >
          Payroll Processing
        </button>

        <button
          className="payslips-link"
          onClick={() => navigate("/payroll/payslips")}
        >
          Payslips
        </button>

        <button
          className="payroll-account-mapping-btn"
          onClick={() => navigate("/payroll/account-mapping")}
        >
          Account Mapping
        </button>
      </div>

      <br />

      {error && (
        <div className="payroll-notice">
          <span>{error}</span>
        </div>
      )}

      <div className="payroll-summary-grid">
        <div className="payroll-summary-card">
          <div className="summary-card-top">
            <span>Total Net Payroll</span>
            <div className="summary-icon purple">
              <Wallet size={21} />
            </div>
          </div>
          <h2>{formatCurrency(totalPayroll)}</h2>
          <p>Across all generated payroll runs</p>
        </div>

        <div className="payroll-summary-card">
          <div className="summary-card-top">
            <span>Paid Amount</span>
            <div className="summary-icon green">
              <CheckCircle size={21} />
            </div>
          </div>
          <h2>{formatCurrency(paidAmount)}</h2>
          <p>{paidCount} paid employee payroll items</p>
        </div>

        <div className="payroll-summary-card">
          <div className="summary-card-top">
            <span>Pending Amount</span>
            <div className="summary-icon orange">
              <Clock size={21} />
            </div>
          </div>
          <h2>{formatCurrency(pendingAmount)}</h2>
          <p>Pending payment or payroll processing</p>
        </div>

        <div className="payroll-summary-card">
          <div className="summary-card-top">
            <span>Payroll Records</span>
            <div className="summary-icon blue">
              <Users size={21} />
            </div>
          </div>
          <h2>{records.length}</h2>
          <p>Employee payroll items across all runs</p>
        </div>
      </div>

      <div className="payroll-content-card">
        <div className="payroll-content-header">
          <div>
            <h2>Payroll Records</h2>
            <p>View employee salary and payment information.</p>
          </div>

          <div className="payroll-period">
            <CalendarDays size={17} />
            <span>
              {latestRun
                ? `Latest: ${getMonthName(latestRun.month)} ${latestRun.year}`
                : "No payroll runs"}
            </span>
          </div>

          <button
            className="payroll-view-button"
            onClick={() => void fetchPayroll()}
            disabled={loading}
            title="Refresh payroll"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        <div className="payroll-toolbar">
          <div className="payroll-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search employee, ID or department..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="payroll-status-filter"
          >
            <option value="ALL">All Status</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
          </select>
        </div>

        <div className="payroll-table-wrapper">
          <table className="payroll-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Period</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="payroll-empty">
                    Loading payroll records...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredRecords.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <div className="payroll-employee">
                          <div className="employee-avatar">
                            {record.employeeName.charAt(0)}
                          </div>
                          <div>
                            <strong>{record.employeeName}</strong>
                            <span>{record.employeeId}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="payroll-department">
                          <strong>{record.department}</strong>
                          <span>{record.designation}</span>
                        </div>
                      </td>

                      <td>
                        {record.month} {record.year}
                      </td>

                      <td>{formatCurrency(record.grossSalary)}</td>

                      <td className="deduction-amount">
                        -{formatCurrency(record.deductions)}
                      </td>

                      <td className="net-salary">
                        {formatCurrency(record.netSalary)}
                      </td>

                      <td>
                        <span
                          className={`payroll-status ${record.status.toLowerCase()}`}
                        >
                          <span className="status-dot" />
                          {record.status}
                        </span>
                      </td>

                      <td>
                        <div className="payroll-record-actions">
                          <button
                            className="payroll-view-button"
                            onClick={() => setSelectedRecord(record)}
                            title="View Payslip"
                          >
                            <Eye size={17} />
                          </button>

                          {record.runStatus === "PROCESSED" &&
                            record.status === "PENDING" && (
                              <button
                                className="payroll-disburse-button"
                                onClick={() => void openDisbursement(record)}
                                title="Pay Salary"
                              >
                                <CreditCard size={16} />
                                Pay
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={8} className="payroll-empty">
                        {error
                          ? "Could not retrieve payroll records."
                          : "No payroll records found."}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="payroll-table-footer">
          Showing {filteredRecords.length} of {records.length} records
        </div>
      </div>

      {/* Payslip modal */}
      {selectedRecord && (
        <div
          className="payroll-modal-overlay"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="payroll-modal payslip-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payroll-modal-header">
              <div>
                <h2>Employee Payslip</h2>
                <p>
                  {selectedRecord.month} {selectedRecord.year}
                </p>
              </div>

              <button
                className="modal-close-button"
                onClick={() => setSelectedRecord(null)}
              >
                <span>×</span>
              </button>
            </div>

            <div className="payslip-employee-info">
              <div className="payslip-avatar">
                {selectedRecord.employeeName.charAt(0)}
              </div>
              <div>
                <h3>{selectedRecord.employeeName}</h3>
                <p>{selectedRecord.employeeId}</p>
                <p>
                  {selectedRecord.designation} · {selectedRecord.department}
                </p>
              </div>
            </div>

            <div className="payslip-section">
              <h3>Earnings</h3>
              <div className="payslip-row">
                <span>Basic Salary</span>
                <strong>
                  {formatCurrency(selectedRecord.basicSalary)}
                </strong>
              </div>
              <div className="payslip-row">
                <span>Allowances</span>
                <strong>
                  {formatCurrency(selectedRecord.allowances)}
                </strong>
              </div>
              <div className="payslip-row payslip-total">
                <span>Gross Salary</span>
                <strong>
                  {formatCurrency(selectedRecord.grossSalary)}
                </strong>
              </div>
            </div>

            <div className="payslip-section">
              <h3>Deductions</h3>
              <div className="payslip-row">
                <span>Total Deductions</span>
                <strong>
                  {formatCurrency(selectedRecord.deductions)}
                </strong>
              </div>
            </div>

            <div className="payslip-net">
              <span>Net Salary</span>
              <strong>
                {formatCurrency(selectedRecord.netSalary)}
              </strong>
            </div>

            <div className="payslip-footer">
              <span>Payment Status</span>
              <span
                className={`payroll-status ${selectedRecord.status.toLowerCase()}`}
              >
                <span className="status-dot" />
                {selectedRecord.status}
              </span>
            </div>

            <button
              className="payslip-close-button"
              onClick={() => setSelectedRecord(null)}
            >
              Close Payslip
            </button>
          </div>
        </div>
      )}

      {/* Salary disbursement modal */}
      {paymentRecord && (
        <div
          className="payroll-modal-overlay"
          onClick={closeDisbursement}
        >
          <div
            className="payroll-modal payroll-disbursement-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payroll-modal-header">
              <div>
                <h2>Disburse Salary</h2>
                <p>
                  {paymentRecord.month} {paymentRecord.year}
                </p>
              </div>

              <button
                className="modal-close-button"
                onClick={closeDisbursement}
                disabled={submittingPayment}
              >
                <span>×</span>
              </button>
            </div>

            <div className="disbursement-employee">
              <strong>{paymentRecord.employeeName}</strong>
              <span>{paymentRecord.employeeId}</span>
              <strong className="disbursement-amount">
                {formatCurrency(paymentRecord.netSalary)}
              </strong>
            </div>

            {paymentError && (
              <div className="payroll-notice">
                {paymentError}
              </div>
            )}

            <div className="disbursement-form">
              <label htmlFor="disbursement-account">
                Payment Account
              </label>

              <select
                id="disbursement-account"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                disabled={loadingAccounts || submittingPayment}
              >
                <option value="">
                  {loadingAccounts
                    ? "Loading accounts..."
                    : "Select Cash / Bank Account"}
                </option>

                {paymentAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.code} - {account.name} (
                    {account.accountCategory})
                  </option>
                ))}
              </select>

              <label htmlFor="disbursement-method">
                Payment Method
              </label>

              <select
                id="disbursement-method"
                value={paymentMethod}
                onChange={(event) =>
                  setPaymentMethod(event.target.value as PaymentMethod)
                }
                disabled={submittingPayment}
              >
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="CARD">Card</option>
                <option value="CHEQUE">Cheque</option>
                <option value="OTHER">Other</option>
              </select>

              <label htmlFor="disbursement-date">
                Payment Date
              </label>

              <input
                id="disbursement-date"
                type="date"
                value={paymentDate}
                onChange={(event) => setPaymentDate(event.target.value)}
                disabled={submittingPayment}
              />

              <label htmlFor="disbursement-notes">
                Notes (Optional)
              </label>

              <textarea
                id="disbursement-notes"
                value={paymentNotes}
                onChange={(event) => setPaymentNotes(event.target.value)}
                placeholder="Enter payment reference or notes..."
                rows={3}
                disabled={submittingPayment}
              />
            </div>

            <div className="disbursement-actions">
              <button
                type="button"
                className="payslip-close-button"
                onClick={closeDisbursement}
                disabled={submittingPayment}
              >
                Cancel
              </button>

              <button
                type="button"
                className="payroll-disburse-button"
                onClick={() => void handleDisbursement()}
                disabled={
                  submittingPayment ||
                  loadingAccounts ||
                  !accountId ||
                  paymentAccounts.length === 0
                }
              >
                {submittingPayment
                  ? "Processing..."
                  : "Confirm Salary Payment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payroll;
