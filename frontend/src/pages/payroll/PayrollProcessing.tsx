
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileText,
  Search,
  Wallet,
  X,
} from "lucide-react";
import api from "../../services/api";
import "./PayrollProcessing.css";



type ProcessingStatus =
  | "DRAFT"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "PROCESSED";

interface PayrollRun {
  id: string;
  month: number;
  year: number;
  employeeCount: number;
  totalGrossSalary: number | string;
  totalDeductions: number | string;
  totalNetSalary: number | string;
  status: ProcessingStatus;
  generatedAt: string | null;
  createdAt: string;
  approvedAt?: string | null;
  processedAt?: string | null;
  items: PayrollItem[];
}

interface PayrollItem {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentName: string;
  designationName: string;
  grossSalary: number | string;
  netSalary: number | string;
  paymentStatus: "PENDING" | "PAID";
  paidAt: string | null;
  payslipNumber: string | null;
}

type ConfirmationAction = "approve" | "process";


const formatCurrency = (amount: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatPeriod = (month: number, year: number) =>
  new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

const formatDate = (date: string | null | undefined) => {
  if (!date) return "—";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusLabel = (status: ProcessingStatus) =>
  status === "UNDER_REVIEW" ? "UNDER REVIEW" : status;

const statusClass = (status: ProcessingStatus) =>
  status.toLowerCase().replace("_", "-");

const getErrorMessage = (error: unknown) => {
  const apiError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    apiError.response?.data?.message ||
    apiError.message ||
    "Something went wrong. Please try again."
  );
};

const PayrollProcessing = () => {
  const navigate = useNavigate();
  const [payingItemId, setPayingItemId] = useState<string | null>(null);

  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [confirmationAction, setConfirmationAction] =
    useState<ConfirmationAction | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const fetchRuns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/payroll/runs");
      const data = response.data?.data;

      setRuns(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRuns();
  }, [fetchRuns]);

  const filteredRuns = useMemo(
    () =>
      runs.filter((run) => {
        const period = formatPeriod(run.month, run.year).toLowerCase();
        const matchesSearch = period.includes(search.toLowerCase());
        const matchesStatus =
          statusFilter === "ALL" || run.status === statusFilter;

        return matchesSearch && matchesStatus;
      }),
    [runs, search, statusFilter],
  );

  const processedCount = runs.filter(
    (run) => run.status === "PROCESSED",
  ).length;

  const pendingCount = runs.filter(
    (run) =>
      run.status === "DRAFT" || run.status === "UNDER_REVIEW",
  ).length;

  const totalNet = runs.reduce(
    (sum, run) => sum + (Number(run.totalNetSalary) || 0),
    0,
  );

  const updateRunStatus = async (
    run: PayrollRun,
    status: ProcessingStatus,
  ) => {
    try {
      setUpdating(true);
      setError("");

      await api.patch(`/payroll/runs/${run.id}/status`, { status });

      setSelectedRun(null);
      setConfirmationAction(null);
      await fetchRuns();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  const markItemAsPaid = async (item: PayrollItem) => {
    try {
      setPayingItemId(item.id);
      setError("");

      const response = await api.patch(
        `/payroll/items/${item.id}/pay`
      );

      const updatedItem: PayrollItem = response.data.data;

      setRuns((previousRuns) =>
        previousRuns.map((run) => ({
          ...run,
          items: (run.items || []).map((existingItem) =>
            existingItem.id === updatedItem.id
              ? { ...existingItem, ...updatedItem }
              : existingItem
          ),
        }))
      );

      setSelectedRun((previousRun) => {
        if (!previousRun) return previousRun;

        return {
          ...previousRun,
          items: (previousRun.items || []).map((existingItem) =>
            existingItem.id === updatedItem.id
              ? { ...existingItem, ...updatedItem }
              : existingItem
          ),
        };
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPayingItemId(null);
    }
  };

  const openConfirmation = (
    action: ConfirmationAction,
    run: PayrollRun,
  ) => {
    setSelectedRun(run);
    setConfirmationAction(action);
  };

  const confirmAction = async () => {
    if (!selectedRun || !confirmationAction) return;

    await updateRunStatus(
      selectedRun,
      confirmationAction === "approve" ? "APPROVED" : "PROCESSED",
    );
  };

  return (
    <div className="payroll-processing-page">
      <div className="processing-header">
        <div>
          <button
            className="processing-back-btn"
            onClick={() => navigate("/payroll")}
          >
            <ArrowLeft size={17} />
            Back to Payroll
          </button>

          <h1>Payroll Processing</h1>
          <p>Review, approve and manage your monthly payroll runs.</p>
        </div>

        <button
          className="processing-generate-btn"
          onClick={() => navigate("/payroll/generate")}
        >
          <Wallet size={17} />
          Generate Payroll
        </button>
      </div>

      {error && (
        <div className="processing-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="processing-stats">
        <div className="processing-stat-card">
          <div className="processing-stat-icon total">
            <FileText size={21} />
          </div>
          <div>
            <span>Total Payroll Runs</span>
            <h2>{runs.length}</h2>
          </div>
        </div>

        <div className="processing-stat-card">
          <div className="processing-stat-icon pending">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Pending Actions</span>
            <h2>{pendingCount}</h2>
          </div>
        </div>

        <div className="processing-stat-card">
          <div className="processing-stat-icon completed">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Processed Runs</span>
            <h2>{processedCount}</h2>
          </div>
        </div>

        <div className="processing-stat-card">
          <div className="processing-stat-icon amount">
            <Wallet size={21} />
          </div>
          <div>
            <span>Total Net Payroll</span>
            <h2>{formatCurrency(totalNet)}</h2>
          </div>
        </div>
      </div>

      <div className="processing-info">
        <div>
          <h3>Payroll Processing Workflow</h3>
          <p>
            Review each payroll run, approve the figures and mark it as
            processed after your organization's payment procedure is complete.
          </p>
        </div>

        <div className="processing-workflow">
          <span className="workflow-draft">Draft</span>
          <span className="workflow-arrow">→</span>
          <span className="workflow-review">Review</span>
          <span className="workflow-arrow">→</span>
          <span className="workflow-approved">Approved</span>
          <span className="workflow-arrow">→</span>
          <span className="workflow-processed">Processed</span>
        </div>
      </div>

      <div className="processing-table-section">
        <div className="processing-table-heading">
          <div>
            <h2>Payroll Run History</h2>
            <p>View and manage all payroll runs.</p>
          </div>
        </div>

        <div className="processing-filters">
          <div className="processing-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search payroll period..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="PROCESSED">Processed</option>
          </select>
        </div>

        <div className="processing-table-wrapper">
          <table className="processing-table">
            <thead>
              <tr>
                <th>Payroll Period</th>
                <th>Employees</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Created Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="processing-empty">
                    Loading payroll runs...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredRuns.map((run) => (
                    <tr key={run.id}>
                      <td>
                        <strong className="processing-period">
                          {formatPeriod(run.month, run.year)}
                        </strong>
                      </td>
                      <td>{run.employeeCount}</td>
                      <td>{formatCurrency(run.totalGrossSalary)}</td>
                      <td>{formatCurrency(run.totalDeductions)}</td>
                      <td className="processing-net">
                        {formatCurrency(run.totalNetSalary)}
                      </td>
                      <td>{formatDate(run.generatedAt || run.createdAt)}</td>
                      <td>
                        <span
                          className={`processing-status ${statusClass(run.status)}`}
                        >
                          {statusLabel(run.status)}
                        </span>
                      </td>
                      <td>
                        <button
                          className="processing-view-btn"
                          onClick={() => setSelectedRun(run)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredRuns.length === 0 && (
                    <tr>
                      <td colSpan={8} className="processing-empty">
                        No payroll runs found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="processing-table-footer">
          Showing {filteredRuns.length} of {runs.length} payroll runs
        </div>
      </div>

      {selectedRun && !confirmationAction && (
        <div
          className="processing-modal-overlay"
          onClick={() => setSelectedRun(null)}
        >
          <div
            className="processing-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="processing-modal-header">
              <div>
                <h2>Payroll Details</h2>
                <p>{formatPeriod(selectedRun.month, selectedRun.year)}</p>
              </div>
              <button onClick={() => setSelectedRun(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="processing-modal-content">
              <div className="processing-detail-row">
                <span>Number of Employees</span>
                <strong>{selectedRun.employeeCount}</strong>
              </div>
              <div className="processing-detail-row">
                <span>Gross Salary</span>
                <strong>{formatCurrency(selectedRun.totalGrossSalary)}</strong>
              </div>
              <div className="processing-detail-row">
                <span>Total Deductions</span>
                <strong>{formatCurrency(selectedRun.totalDeductions)}</strong>
              </div>
              <div className="processing-detail-row">
                <span>Created Date</span>
                <strong>
                  {formatDate(selectedRun.generatedAt || selectedRun.createdAt)}
                </strong>
              </div>
              {selectedRun.approvedAt && (
                <div className="processing-detail-row">
                  <span>Approved Date</span>
                  <strong>{formatDate(selectedRun.approvedAt)}</strong>
                </div>
              )}
              {selectedRun.processedAt && (
                <div className="processing-detail-row">
                  <span>Processed Date</span>
                  <strong>{formatDate(selectedRun.processedAt)}</strong>
                </div>
              )}

              <div className="processing-net-total">
                <span>Net Payroll</span>
                <strong>{formatCurrency(selectedRun.totalNetSalary)}</strong>
              </div>

              <div className="processing-current-status">
                Current Status:
                <span
                  className={`processing-status ${statusClass(selectedRun.status)}`}
                >
                  {statusLabel(selectedRun.status)}
                </span>
              </div>
              <div className="processing-payment-section">
                <h3>Employee Payment Details</h3>

                <div className="processing-payment-summary">
                  <span>
                    Paid:{" "}
                    {selectedRun.items?.filter(
                      (item) => item.paymentStatus === "PAID"
                    ).length || 0}
                  </span>

                  <span>
                    Pending:{" "}
                    {selectedRun.items?.filter(
                      (item) => item.paymentStatus === "PENDING"
                    ).length || 0}
                  </span>
                </div>

                <div className="processing-payment-table-wrapper">
                  <table className="processing-payment-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Net Salary</th>
                        <th>Payment Status</th>
                        <th>Payment Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {selectedRun.items?.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.employeeName}</strong>
                            <small>{item.employeeNumber}</small>
                          </td>

                          <td>{formatCurrency(item.netSalary)}</td>

                          <td>
                            <span
                              className={`processing-payment-status ${item.paymentStatus === "PAID"
                                  ? "paid"
                                  : "pending"
                                }`}
                            >
                              {item.paymentStatus}
                            </span>
                          </td>

                          <td>{formatDate(item.paidAt)}</td>

                          <td>
                            {item.paymentStatus === "PAID" ? (
                              <span className="processing-payment-complete">
                                <CheckCircle2 size={15} />
                                Paid
                              </span>
                            ) : selectedRun.status !== "PROCESSED" ? (
                              <span className="processing-payment-waiting">
                                Awaiting processing
                              </span>
                            ) : (
                              <button
                                className="processing-mark-paid-btn"
                                disabled={payingItemId !== null}
                                onClick={() => void markItemAsPaid(item)}
                              >
                                {payingItemId === item.id
                                  ? "Updating..."
                                  : "Mark as Paid"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}

                      {(!selectedRun.items || selectedRun.items.length === 0) && (
                        <tr>
                          <td colSpan={5} className="processing-empty">
                            No employee payroll items found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="processing-modal-actions">
              <button
                className="processing-cancel-btn"
                onClick={() => setSelectedRun(null)}
                disabled={updating}
              >
                Close
              </button>

              {selectedRun.status === "DRAFT" && (
                <button
                  className="processing-review-btn"
                  disabled={updating}
                  onClick={() =>
                    updateRunStatus(selectedRun, "UNDER_REVIEW")
                  }
                >
                  {updating ? "Saving..." : "Start Review"}
                </button>
              )}

              {selectedRun.status === "UNDER_REVIEW" && (
                <button
                  className="processing-approve-btn"
                  disabled={updating}
                  onClick={() => openConfirmation("approve", selectedRun)}
                >
                  Approve Payroll
                </button>
              )}

              {selectedRun.status === "APPROVED" && (
                <button
                  className="processing-complete-btn"
                  disabled={updating}
                  onClick={() => openConfirmation("process", selectedRun)}
                >
                  Mark as Processed
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedRun && confirmationAction && (
        <div className="processing-modal-overlay">
          <div className="processing-confirm-modal">
            <div className="processing-confirm-icon">
              <CheckCircle2 size={26} />
            </div>

            <h2>
              {confirmationAction === "approve"
                ? "Approve Payroll?"
                : "Mark Payroll as Processed?"}
            </h2>

            <p>
              {confirmationAction === "approve"
                ? `Are you sure you want to approve payroll for ${formatPeriod(
                  selectedRun.month,
                  selectedRun.year,
                )}?`
                : `Confirm that the payment procedure for ${formatPeriod(
                  selectedRun.month,
                  selectedRun.year,
                )} has been completed.`}
            </p>

            <p className="processing-demo-note">
              This updates the payroll workflow in the database. It does not
              initiate or transfer any money.
            </p>

            <div className="processing-modal-actions">
              <button
                className="processing-cancel-btn"
                disabled={updating}
                onClick={() => setConfirmationAction(null)}
              >
                Cancel
              </button>
              <button
                className="processing-approve-btn"
                disabled={updating}
                onClick={() => void confirmAction()}
              >
                {updating ? "Saving..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayrollProcessing;
