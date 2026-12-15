
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  Wallet,
  CalendarDays,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import "./EmployeePages.css";

interface Payslip {
  id: string;
  employeeNumber: string;
  employeeName: string;
  departmentName: string;
  designationName: string;

  workingDays: number;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  payableDays: string | number;

  basicSalary: string | number;
  hra: string | number;
  transportAllowance: string | number;
  otherAllowances: string | number;
  grossSalary: string | number;

  pf: string | number;
  professionalTax: string | number;
  otherDeductions: string | number;
  totalDeductions: string | number;

  netSalary: string | number;
  paymentStatus: "PENDING" | "PAID";
  paidAt: string | null;
  payslipNumber: string | null;
  generatedAt: string | null;

  payrollRun: {
    id: string;
    month: number;
    year: number;
    status: string;
    processedAt: string | null;
  };
}

const formatCurrency = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatMonth = (month: number, year: number) =>
  new Date(year, month - 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

const formatDate = (value: string | null) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Escape dynamic values before inserting them into printable HTML.
const escapeHtml = (value: string | number | null | undefined) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const EmployeePayslips = () => {
  const navigate = useNavigate();

  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [selected, setSelected] = useState<Payslip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayslips = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/payroll/me/payslips");

      const data: Payslip[] = response.data.data ?? [];

      setPayslips(data);

      setSelected((current) =>
        current
          ? data.find((item) => item.id === current.id) ?? null
          : data[0] ?? null
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load your payslips."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayslips();
  }, []);

  const downloadPayslip = () => {
    if (!selected) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      setError("Please allow pop-ups to print your payslip.");
      return;
    }

    const money = (value: string | number) =>
      escapeHtml(formatCurrency(value));

    const month = escapeHtml(
      formatMonth(selected.payrollRun.month, selected.payrollRun.year)
    );

    const employeeName = escapeHtml(selected.employeeName);
    const employeeNumber = escapeHtml(selected.employeeNumber);
    const department = escapeHtml(selected.departmentName);
    const designation = escapeHtml(selected.designationName);
    const payslipNumber = escapeHtml(
      selected.payslipNumber ?? "Not assigned"
    );

    const paymentDate = escapeHtml(formatDate(selected.paidAt));
    const processedDate = escapeHtml(
      formatDate(selected.payrollRun.processedAt)
    );

    const paymentStatus = escapeHtml(selected.paymentStatus);

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Payslip - ${payslipNumber}</title>
          <meta charset="UTF-8" />
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 35px;
              color: #222;
            }

            h1, h2 {
              margin-bottom: 8px;
            }

            .muted {
              color: #666;
            }

            .section {
              margin-top: 25px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 12px;
            }

            th, td {
              border: 1px solid #ddd;
              padding: 11px;
              text-align: left;
            }

            th {
              background: #f4f5f7;
            }

            .net {
              font-size: 22px;
              font-weight: bold;
              margin-top: 25px;
            }

            @media print {
              button {
                display: none;
              }
            }
          </style>
        </head>

        <body>
          <h1>NEXORA HRMS</h1>
          <h2>Employee Payslip</h2>

          <p class="muted">${month}</p>

          <p><strong>Employee:</strong> ${employeeName}</p>
          <p><strong>Employee ID:</strong> ${employeeNumber}</p>
          <p><strong>Department:</strong> ${department}</p>
          <p><strong>Designation:</strong> ${designation}</p>
          <p><strong>Payslip Number:</strong> ${payslipNumber}</p>

          <div class="section">
            <h2>Earnings</h2>

            <table>
              <tr><th>Component</th><th>Amount</th></tr>
              <tr><td>Basic Salary</td><td>${money(selected.basicSalary)}</td></tr>
              <tr><td>HRA</td><td>${money(selected.hra)}</td></tr>
              <tr><td>Transport Allowance</td><td>${money(selected.transportAllowance)}</td></tr>
              <tr><td>Other Allowances</td><td>${money(selected.otherAllowances)}</td></tr>
              <tr><th>Gross Salary</th><th>${money(selected.grossSalary)}</th></tr>
            </table>
          </div>

          <div class="section">
            <h2>Deductions</h2>

            <table>
              <tr><th>Component</th><th>Amount</th></tr>
              <tr><td>Provident Fund</td><td>${money(selected.pf)}</td></tr>
              <tr><td>Professional Tax</td><td>${money(selected.professionalTax)}</td></tr>
              <tr><td>Other Deductions</td><td>${money(selected.otherDeductions)}</td></tr>
              <tr><th>Total Deductions</th><th>${money(selected.totalDeductions)}</th></tr>
            </table>
          </div>

          <div class="section">
            <h2>Attendance Summary</h2>

            <table>
              <tr><th>Component</th><th>Days</th></tr>
              <tr><td>Working Days</td><td>${escapeHtml(selected.workingDays)}</td></tr>
              <tr><td>Present Days</td><td>${escapeHtml(selected.presentDays)}</td></tr>
              <tr><td>Half Days</td><td>${escapeHtml(selected.halfDays)}</td></tr>
              <tr><td>Absent Days</td><td>${escapeHtml(selected.absentDays)}</td></tr>
              <tr><td>Payable Days</td><td>${escapeHtml(selected.payableDays)}</td></tr>
            </table>
          </div>

          <p class="net">Net Salary: ${money(selected.netSalary)}</p>

          <p><strong>Payment Status:</strong> ${paymentStatus}</p>
          <p><strong>Payment Date:</strong> ${paymentDate}</p>
          <p><strong>Payroll Processed Date:</strong> ${processedDate}</p>

          <p class="muted">Generated from NEXORA HRMS</p>

          <script>
            window.onload = () => window.print();
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  return (
    <div className="employee-page">
      <div className="employee-page-header">
        <div>
          <button
            className="employee-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={18} />
            Dashboard
          </button>

          <h1>My Payslips</h1>
          <p>View your salary details and processed payslips.</p>
        </div>

        <button
          className="employee-refresh-button"
          onClick={loadPayslips}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="employee-stats-grid">
        <div className="employee-stat-card">
          <Wallet />
          <div>
            <span>Total Payslips</span>
            <h2>{payslips.length}</h2>
          </div>
        </div>

        <div className="employee-stat-card">
          <CalendarDays />
          <div>
            <span>Paid Payslips</span>
            <h2>
              {payslips.filter((p) => p.paymentStatus === "PAID").length}
            </h2>
          </div>
        </div>
      </div>

      {error && <div className="employee-error">{error}</div>}

      <div className="employee-payslip-layout">
        <div className="employee-content-card">
          <div className="employee-card-heading">
            <div>
              <h2>Salary History</h2>
              <p>Select a month to view its payslip.</p>
            </div>
          </div>

          {loading ? (
            <div className="employee-empty-state">
              Loading payslips...
            </div>
          ) : payslips.length === 0 ? (
            <div className="employee-empty-state">
              No processed payslips are available yet.
            </div>
          ) : (
            <div className="employee-payslip-list">
              {payslips.map((payslip) => (
                <button
                  key={payslip.id}
                  className={`employee-payslip-item ${
                    selected?.id === payslip.id ? "selected" : ""
                  }`}
                  onClick={() => setSelected(payslip)}
                >
                  <div>
                    <strong>
                      {formatMonth(
                        payslip.payrollRun.month,
                        payslip.payrollRun.year
                      )}
                    </strong>

                    <span>
                      {payslip.payslipNumber ?? "Payslip"}
                    </span>
                  </div>

                  <div className="employee-payslip-amount">
                    <strong>{formatCurrency(payslip.netSalary)}</strong>

                    <span
                      className={`employee-status employee-status-${payslip.paymentStatus.toLowerCase()}`}
                    >
                      {payslip.paymentStatus}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="employee-content-card employee-payslip-detail">
          {!selected ? (
            <div className="employee-empty-state">
              Select a payslip to view its details.
            </div>
          ) : (
            <>
              <div className="employee-card-heading">
                <div>
                  <h2>Payslip Details</h2>
                  <p>
                    {formatMonth(
                      selected.payrollRun.month,
                      selected.payrollRun.year
                    )}
                  </p>
                </div>

                <button
                  className="employee-download-button"
                  onClick={downloadPayslip}
                >
                  <Download size={16} />
                  Print / Save PDF
                </button>
              </div>

              <div className="employee-salary-total">
                <span>Net Salary</span>

                <h2>{formatCurrency(selected.netSalary)}</h2>

                <span
                  className={`employee-status employee-status-${selected.paymentStatus.toLowerCase()}`}
                >
                  {selected.paymentStatus}
                </span>
              </div>

              <div className="employee-salary-section">
                <h3>Employee Information</h3>

                <div className="employee-salary-row">
                  <span>Employee</span>
                  <strong>{selected.employeeName}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Employee ID</span>
                  <strong>{selected.employeeNumber}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Department</span>
                  <strong>{selected.departmentName}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Designation</span>
                  <strong>{selected.designationName}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Payslip Number</span>
                  <strong>{selected.payslipNumber ?? "Not assigned"}</strong>
                </div>
              </div>

              <div className="employee-salary-section">
                <h3>Earnings</h3>

                <div className="employee-salary-row">
                  <span>Basic Salary</span>
                  <strong>{formatCurrency(selected.basicSalary)}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>HRA</span>
                  <strong>{formatCurrency(selected.hra)}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Transport Allowance</span>
                  <strong>{formatCurrency(selected.transportAllowance)}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Other Allowances</span>
                  <strong>{formatCurrency(selected.otherAllowances)}</strong>
                </div>

                <div className="employee-salary-row total">
                  <span>Gross Salary</span>
                  <strong>{formatCurrency(selected.grossSalary)}</strong>
                </div>
              </div>

              <div className="employee-salary-section">
                <h3>Deductions</h3>

                <div className="employee-salary-row">
                  <span>Provident Fund</span>
                  <strong>{formatCurrency(selected.pf)}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Professional Tax</span>
                  <strong>{formatCurrency(selected.professionalTax)}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Other Deductions</span>
                  <strong>{formatCurrency(selected.otherDeductions)}</strong>
                </div>

                <div className="employee-salary-row total">
                  <span>Total Deductions</span>
                  <strong>{formatCurrency(selected.totalDeductions)}</strong>
                </div>
              </div>

              <div className="employee-salary-section">
                <h3>Attendance Summary</h3>

                <div className="employee-salary-row">
                  <span>Working Days</span>
                  <strong>{selected.workingDays}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Present Days</span>
                  <strong>{selected.presentDays}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Half Days</span>
                  <strong>{selected.halfDays}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Absent Days</span>
                  <strong>{selected.absentDays}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Payable Days</span>
                  <strong>{selected.payableDays}</strong>
                </div>
              </div>

              <div className="employee-salary-section">
                <h3>Payment Information</h3>

                <div className="employee-salary-row">
                  <span>Payment Status</span>
                  <strong>{selected.paymentStatus}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Payment Date</span>
                  <strong>{formatDate(selected.paidAt)}</strong>
                </div>

                <div className="employee-salary-row">
                  <span>Payroll Processed</span>
                  <strong>{formatDate(selected.payrollRun.processedAt)}</strong>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeePayslips;
