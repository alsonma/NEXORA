
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  Eye,
  FileText,
  Printer,
  Search,
  X,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api.ts";
import "./Payslips.css";

type PayrollRunStatus =
  | "DRAFT"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "PROCESSED";

type PaymentStatus = "PENDING" | "PAID";
type PayslipStatus = "PROCESSING" | PaymentStatus;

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
  payslipNumber: string | null;
  generatedAt: string;
}

interface PayrollRun {
  id: string;
  month: number;
  year: number;
  status: PayrollRunStatus;
  processedAt: string | null;
  generatedAt: string;
  items: PayrollItem[];
}

interface Payslip {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  month: number;
  year: number;
  basicSalary: number;
  hra: number;
  transportAllowance: number;
  otherAllowances: number;
  grossSalary: number;
  pf: number;
  professionalTax: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  paymentDate: string | null;
  payslipNumber: string | null;
  status: PayslipStatus;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const getMonthName = (month: number) =>
  new Date(2000, month - 1).toLocaleString("en-IN", {
    month: "long",
  });

const formatDate = (date: string | null) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toNumber = (value: number | string) => Number(value) || 0;

const getEarnings = (payslip: Payslip) => [
  { label: "Basic Salary", amount: payslip.basicSalary },
  { label: "House Rent Allowance", amount: payslip.hra },
  { label: "Transport Allowance", amount: payslip.transportAllowance },
  { label: "Other Allowances", amount: payslip.otherAllowances },
];

const getDeductions = (payslip: Payslip) => [
  { label: "Provident Fund (PF)", amount: payslip.pf },
  { label: "Professional Tax", amount: payslip.professionalTax },
  { label: "Other Deductions", amount: payslip.otherDeductions },
];

const getGross = (payslip: Payslip) => payslip.grossSalary;

const getTotalDeductions = (payslip: Payslip) =>
  payslip.totalDeductions;

const getNetSalary = (payslip: Payslip) => payslip.netSalary;

const Payslips = () => {
  const navigate = useNavigate();

  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [selectedYear, setSelectedYear] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedPayslip, setSelectedPayslip] =
    useState<Payslip | null>(null);

  const fetchPayslips = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<{
        success: boolean;
        data: PayrollRun[];
      }>("/payroll/runs");

      const runs = response.data.data ?? [];

      const formattedPayslips: Payslip[] = runs.flatMap((run) =>
        (run.items ?? []).map((item) => ({
          id: item.id,
          employeeId: item.employeeNumber,
          employeeName: item.employeeName,
          department: item.departmentName || "Unassigned",
          designation: item.designationName || "Unassigned",

          month: run.month,
          year: run.year,

          basicSalary: toNumber(item.basicSalary),
          hra: toNumber(item.hra),
          transportAllowance: toNumber(item.transportAllowance),
          otherAllowances: toNumber(item.otherAllowances),
          grossSalary: toNumber(item.grossSalary),

          pf: toNumber(item.pf),
          professionalTax: toNumber(item.professionalTax),
          otherDeductions: toNumber(item.otherDeductions),
          totalDeductions: toNumber(item.totalDeductions),

          netSalary: toNumber(item.netSalary),

          paymentDate:
            item.paymentStatus === "PAID"
              ? item.paidAt
              : null,

          payslipNumber: item.payslipNumber,

          status:
            run.status !== "PROCESSED"
              ? "PROCESSING"
              : item.paymentStatus,
        }))
      );

      setPayslips(formattedPayslips);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load payslips. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPayslips();
  }, []);

  const years = Array.from(
    new Set(payslips.map((payslip) => payslip.year))
  ).sort((a, b) => b - a);

  const filteredPayslips = useMemo(() => {
    return payslips.filter((payslip) => {
      const matchesSearch =
        payslip.employeeName.toLowerCase().includes(search.toLowerCase()) ||
        payslip.employeeId.toLowerCase().includes(search.toLowerCase());

      const matchesMonth =
        selectedMonth === "ALL" ||
        payslip.month === Number(selectedMonth);

      const matchesYear =
        selectedYear === "ALL" ||
        payslip.year === Number(selectedYear);

      const matchesStatus =
        selectedStatus === "ALL" ||
        payslip.status === selectedStatus;

      return (
        matchesSearch &&
        matchesMonth &&
        matchesYear &&
        matchesStatus
      );
    });
  }, [
    payslips,
    search,
    selectedMonth,
    selectedYear,
    selectedStatus,
  ]);

  const generatedCount = payslips.filter(
    (payslip) => payslip.status !== "PROCESSING"
  ).length;

  const pendingCount = payslips.filter(
    (payslip) =>
      payslip.status === "PENDING" ||
      payslip.status === "PROCESSING"
  ).length;

  const totalNetSalary = payslips
    .filter((payslip) => payslip.status === "PAID")
    .reduce((total, payslip) => total + getNetSalary(payslip), 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="payslips-page">
      <div className="payslips-header no-print">
        <div>
          <button
            className="payslips-back-btn"
            onClick={() => navigate("/payroll")}
          >
            <ArrowLeft size={17} />
            Back to Payroll
          </button>

          <h1>Payslip Management</h1>
          <p>View, manage and print employee salary slips.</p>
        </div>

        <div className="payslips-header-icon">
          <FileText size={22} />
          <span>Payslip Center</span>
        </div>
      </div>

      <div className="payslips-stats no-print">
        <div className="payslip-stat-card">
          <div className="payslip-stat-icon total">
            <FileText size={21} />
          </div>
          <div>
            <span>Total Payslips</span>
            <h2>{payslips.length}</h2>
          </div>
        </div>

        <div className="payslip-stat-card">
          <div className="payslip-stat-icon generated">
            <Download size={21} />
          </div>
          <div>
            <span>Processed</span>
            <h2>{generatedCount}</h2>
          </div>
        </div>

        <div className="payslip-stat-card">
          <div className="payslip-stat-icon pending">
            <FileText size={21} />
          </div>
          <div>
            <span>Pending / Processing</span>
            <h2>{pendingCount}</h2>
          </div>
        </div>

        <div className="payslip-stat-card">
          <div className="payslip-stat-icon salary">
            <Download size={21} />
          </div>
          <div>
            <span>Paid Net Salary</span>
            <h2>{formatCurrency(totalNetSalary)}</h2>
          </div>
        </div>
      </div>

      <div className="payslips-table-section no-print">
        <div className="payslips-section-heading">
          <div>
            <h2>Employee Payslips</h2>
            <p>Search and filter employee payslips.</p>
          </div>

          <button
            className="payslip-view-btn"
            onClick={() => void fetchPayslips()}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {error && <p className="payslips-empty">{error}</p>}

        <div className="payslips-filters">
          <div className="payslips-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search employee name or ID..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
          >
            <option value="ALL">All Months</option>
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                {getMonthName(index + 1)}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(event) => setSelectedYear(event.target.value)}
          >
            <option value="ALL">All Years</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
          </select>
        </div>

        <div className="payslips-table-wrapper">
          <table className="payslips-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Period</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Payment Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="payslips-empty">
                    Loading payslips...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredPayslips.map((payslip) => (
                    <tr key={payslip.id}>
                      <td>
                        <div className="payslip-employee">
                          <div className="payslip-avatar">
                            {payslip.employeeName.charAt(0)}
                          </div>
                          <div>
                            <strong>{payslip.employeeName}</strong>
                            <span>{payslip.employeeId}</span>
                          </div>
                        </div>
                      </td>

                      <td>{payslip.department}</td>
                      <td>
                        {getMonthName(payslip.month)} {payslip.year}
                      </td>
                      <td>{formatCurrency(getGross(payslip))}</td>
                      <td>
                        {formatCurrency(getTotalDeductions(payslip))}
                      </td>
                      <td className="payslip-net-value">
                        {formatCurrency(getNetSalary(payslip))}
                      </td>
                      <td>{formatDate(payslip.paymentDate)}</td>
                      <td>
                        <span
                          className={`payslip-status ${payslip.status.toLowerCase()}`}
                        >
                          {payslip.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="payslip-view-btn"
                          disabled={payslip.status === "PROCESSING"}
                          onClick={() => setSelectedPayslip(payslip)}
                        >
                          <Eye size={15} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredPayslips.length === 0 && (
                    <tr>
                      <td colSpan={9} className="payslips-empty">
                        No payslips found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="payslips-table-footer">
          Showing {filteredPayslips.length} of {payslips.length} payslips
        </div>
      </div>

      {selectedPayslip && (
        <div
          className="payslip-modal-overlay"
          onClick={() => setSelectedPayslip(null)}
        >
          <div
            className="payslip-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payslip-modal-header no-print">
              <div>
                <h2>Payslip Preview</h2>
                <p>
                  {getMonthName(selectedPayslip.month)}{" "}
                  {selectedPayslip.year}
                </p>
              </div>

              <button onClick={() => setSelectedPayslip(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="payslip-document" id="payslip-document">
              <div className="payslip-document-brand">
                <div className="payslip-logo">N</div>
                <div>
                  <h2>NEXORA</h2>
                  <p>Employee Payroll Statement</p>
                </div>
              </div>

              <div className="payslip-document-title">
                <h2>PAYSLIP</h2>
                <span>
                  {getMonthName(selectedPayslip.month)}{" "}
                  {selectedPayslip.year}
                </span>
              </div>

              <div className="payslip-employee-info">
                <div>
                  <span>Employee Name</span>
                  <strong>{selectedPayslip.employeeName}</strong>
                </div>
                <div>
                  <span>Employee ID</span>
                  <strong>{selectedPayslip.employeeId}</strong>
                </div>
                <div>
                  <span>Department</span>
                  <strong>{selectedPayslip.department}</strong>
                </div>
                <div>
                  <span>Designation</span>
                  <strong>{selectedPayslip.designation}</strong>
                </div>
                <div>
                  <span>Pay Period</span>
                  <strong>
                    {getMonthName(selectedPayslip.month)}{" "}
                    {selectedPayslip.year}
                  </strong>
                </div>
                <div>
                  <span>Payment Date</span>
                  <strong>{formatDate(selectedPayslip.paymentDate)}</strong>
                </div>
                {selectedPayslip.payslipNumber && (
                  <div>
                    <span>Payslip Number</span>
                    <strong>{selectedPayslip.payslipNumber}</strong>
                  </div>
                )}
              </div>

              <div className="payslip-breakdown">
                <div className="payslip-breakdown-column">
                  <h3>Earnings</h3>
                  {getEarnings(selectedPayslip).map((item) => (
                    <div className="payslip-breakdown-row" key={item.label}>
                      <span>{item.label}</span>
                      <strong>{formatCurrency(item.amount)}</strong>
                    </div>
                  ))}
                  <div className="payslip-breakdown-total">
                    <span>Gross Earnings</span>
                    <strong>
                      {formatCurrency(getGross(selectedPayslip))}
                    </strong>
                  </div>
                </div>

                <div className="payslip-breakdown-column">
                  <h3>Deductions</h3>
                  {getDeductions(selectedPayslip).map((item) => (
                    <div className="payslip-breakdown-row" key={item.label}>
                      <span>{item.label}</span>
                      <strong>{formatCurrency(item.amount)}</strong>
                    </div>
                  ))}
                  <div className="payslip-breakdown-total">
                    <span>Total Deductions</span>
                    <strong>
                      {formatCurrency(getTotalDeductions(selectedPayslip))}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="payslip-net-box">
                <div>
                  <span>Net Salary Payable</span>
                  <p>
                    {getMonthName(selectedPayslip.month)}{" "}
                    {selectedPayslip.year}
                  </p>
                </div>
                <strong>
                  {formatCurrency(getNetSalary(selectedPayslip))}
                </strong>
              </div>

              <p className="payslip-document-note">
                This is a computer-generated payslip from NEXORA.
              </p>
            </div>

            <div className="payslip-modal-actions no-print">
              <button
                className="payslip-close-btn"
                onClick={() => setSelectedPayslip(null)}
              >
                Close
              </button>

              <button
                className="payslip-print-btn"
                onClick={handlePrint}
              >
                <Printer size={16} />
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payslips;
