
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Calculator,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  Search,
  Users,
  X,
  Loader2,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";
import "./GeneratePayroll.css";

interface Employee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  departmentId?: string | null;
  designationId?: string | null;
}

interface Department {
  id: string;
  name: string;
  code?: string;
}

interface SalaryStructure {
  id: string;
  employeeId: string;
  basicSalary: number | string;
  hra: number | string;
  transportAllowance: number | string;
  otherAllowances: number | string;
  pf: number | string;
  professionalTax: number | string;
  otherDeductions: number | string;
  currency: string;
  employee: Employee;
}

interface PayrollItem {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentName: string;
  designationName: string;
  workingDays: number;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  payableDays: number;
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
}

interface PayrollRun {
  id: string;
  month: number;
  year: number;
  employeeCount: number;
  totalGrossSalary: number | string;
  totalDeductions: number | string;
  totalNetSalary: number | string;
  status: string;
  items: PayrollItem[];
}

const formatCurrency = (amount: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const getNumber = (value: number | string) => Number(value || 0);

const getErrorMessage = (error: any) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const GeneratePayroll = () => {
  const navigate = useNavigate();

  const [salaryStructures, setSalaryStructures] = useState<SalaryStructure[]>([]);
  const [departmentList, setDepartmentList] = useState<Department[]>([]);
  const [payrollRun, setPayrollRun] = useState<PayrollRun | null>(null);

  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const monthName = new Date(year, month - 1).toLocaleString("en-IN", {
    month: "long",
  });

  const departmentNameById = useMemo(() => {
    return new Map(
      departmentList.map((item) => [item.id, item.name])
    );
  }, [departmentList]);

  const getDepartmentName = (departmentId?: string | null) => {
    if (!departmentId) return "Unassigned";
    return departmentNameById.get(departmentId) || "Unassigned";
  };

  const loadSalaryStructures = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const [salaryResult, departmentResult] = await Promise.allSettled([
        api.get("/payroll/salary-structures", {
          params: {
            page: 1,
            limit: 100,
          },
        }),
        api.get("/departments"),
      ]);

      if (salaryResult.status === "rejected") {
        throw salaryResult.reason;
      }

      setSalaryStructures(salaryResult.value.data.data || []);

      if (departmentResult.status === "fulfilled") {
        setDepartmentList(departmentResult.value.data.data || []);
      } else {
        setDepartmentList([]);
        setErrorMessage(
          "Salary structures loaded, but department names could not be retrieved."
        );
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSalaryStructures();
  }, []);

  const departments = useMemo(() => {
    const options = departmentList.map((item) => ({
      id: item.id,
      name: item.name,
    }));

    const hasUnassigned = salaryStructures.some(
      (item) => !item.employee.departmentId ||
        !departmentNameById.has(item.employee.departmentId)
    );

    if (hasUnassigned) {
      options.push({
        id: "UNASSIGNED",
        name: "Unassigned",
      });
    }

    return options;
  }, [departmentList, salaryStructures, departmentNameById]);

  const filteredStructures = useMemo(() => {
    return salaryStructures.filter((item) => {
      const employeeName =
        `${item.employee.firstName} ${item.employee.lastName}`.toLowerCase();

      const matchesSearch =
        employeeName.includes(search.toLowerCase()) ||
        item.employee.employeeNumber
          .toLowerCase()
          .includes(search.toLowerCase());

      const employeeDepartment = item.employee.departmentId;
      const matchesDepartment =
        department === "ALL" ||
        (department === "UNASSIGNED"
          ? !employeeDepartment || !departmentNameById.has(employeeDepartment)
          : employeeDepartment === department);

      return matchesSearch && matchesDepartment;
    });
  }, [salaryStructures, search, department, departmentNameById]);

  const totals = useMemo(() => {
    return salaryStructures.reduce(
      (result, item) => {
        const basic = getNumber(item.basicSalary);
        const hra = getNumber(item.hra);
        const transport = getNumber(item.transportAllowance);
        const otherAllowances = getNumber(item.otherAllowances);

        const gross = basic + hra + transport + otherAllowances;

        const deductions =
          getNumber(item.pf) +
          getNumber(item.professionalTax) +
          getNumber(item.otherDeductions);

        return {
          gross: result.gross + gross,
          deductions: result.deductions + deductions,
          net: result.net + gross - deductions,
        };
      },
      { gross: 0, deductions: 0, net: 0 }
    );
  }, [salaryStructures]);

  const generatedItems = payrollRun?.items || [];

  const filteredGeneratedItems = useMemo(() => {
    return generatedItems.filter((item) => {
      const matchesSearch =
        item.employeeName.toLowerCase().includes(search.toLowerCase()) ||
        item.employeeNumber.toLowerCase().includes(search.toLowerCase());

      const selectedDepartmentName =
        department === "ALL"
          ? ""
          : department === "UNASSIGNED"
            ? "Unassigned"
            : departmentNameById.get(department) || "";

      const matchesDepartment =
        department === "ALL" ||
        (item.departmentName || "Unassigned") === selectedDepartmentName;

      return matchesSearch && matchesDepartment;
    });
  }, [generatedItems, search, department, departmentNameById]);

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await api.post("/payroll/generate", {
        month,
        year,
      });

      const generatedPayroll = response.data.data as PayrollRun;

      setPayrollRun(generatedPayroll);
      setShowConfirmation(false);

      setSuccessMessage(
        `Payroll successfully generated for ${monthName} ${year}.`
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setShowConfirmation(false);
    } finally {
      setGenerating(false);
    }
  };

  const displayItems = payrollRun
    ? filteredGeneratedItems
    : filteredStructures;

  return (
    <div className="generate-payroll-page">
      <div className="generate-payroll-header">
        <div>
          <button
            className="payroll-back-btn"
            onClick={() => navigate("/payroll")}
          >
            <ArrowLeft size={17} />
            Back to Payroll
          </button>

          <h1>Generate Payroll</h1>
          <p>
            Review employee salaries and generate monthly payroll using
            attendance records.
          </p>
        </div>

        <div className="payroll-period">
          <CalendarDays size={18} />
          <span>
            {monthName} {year}
          </span>
        </div>
      </div>

      <div className="payroll-period-controls">
        <div className="payroll-control">
          <label>Payroll Month</label>
          <select
            value={month}
            disabled={!!payrollRun || generating}
            onChange={(event) => {
              setMonth(Number(event.target.value));
              setErrorMessage("");
              setSuccessMessage("");
            }}
          >
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                {new Date(2000, index).toLocaleString("en-IN", {
                  month: "long",
                })}
              </option>
            ))}
          </select>
        </div>

        <div className="payroll-control">
          <label>Payroll Year</label>
          <select
            value={year}
            disabled={!!payrollRun || generating}
            onChange={(event) => {
              setYear(Number(event.target.value));
              setErrorMessage("");
              setSuccessMessage("");
            }}
          >
            {Array.from({ length: 5 }, (_, index) => {
              const optionYear = new Date().getFullYear() - 2 + index;

              return (
                <option key={optionYear} value={optionYear}>
                  {optionYear}
                </option>
              );
            })}
          </select>
        </div>

        <div className="payroll-period-note">
          <CalendarDays size={17} />
          <span>
            Generating payroll for {monthName} {year}
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="payroll-error-message">
          <X size={19} />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="payroll-success-message">
          <CheckCircle2 size={19} />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="payroll-generation-stats">
        <div className="generation-stat-card">
          <div className="generation-stat-icon employees">
            <Users size={21} />
          </div>
          <div>
            <span>Total Employees</span>
            <h2>
              {payrollRun
                ? payrollRun.employeeCount
                : salaryStructures.length}
            </h2>
          </div>
        </div>

        <div className="generation-stat-card">
          <div className="generation-stat-icon gross">
            <CircleDollarSign size={21} />
          </div>
          <div>
            <span>Gross Salary</span>
            <h2>
              {formatCurrency(
                payrollRun?.totalGrossSalary ?? totals.gross
              )}
            </h2>
          </div>
        </div>

        <div className="generation-stat-card">
          <div className="generation-stat-icon deductions">
            <Calculator size={21} />
          </div>
          <div>
            <span>Total Deductions</span>
            <h2>
              {formatCurrency(
                payrollRun?.totalDeductions ?? totals.deductions
              )}
            </h2>
          </div>
        </div>

        <div className="generation-stat-card">
          <div className="generation-stat-icon net">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Net Payroll</span>
            <h2>
              {formatCurrency(
                payrollRun?.totalNetSalary ?? totals.net
              )}
            </h2>
          </div>
        </div>
      </div>

      <div className="payroll-readiness">
        <div>
          <h3>
            {payrollRun ? "Payroll Generated" : "Salary Structure Readiness"}
          </h3>
          <p>
            {payrollRun
              ? `Payroll contains ${payrollRun.employeeCount} employees.`
              : `${salaryStructures.length} employees have salary structures.`}
          </p>
        </div>

        <div className="readiness-counts">
          <span className="ready-count">
            {payrollRun ? payrollRun.status : `${salaryStructures.length} Ready`}
          </span>
        </div>
      </div>

      <div className="payroll-table-section">
        <div className="payroll-table-heading">
          <div>
            <h2>Employee Payroll Details</h2>
            <p>
              {payrollRun
                ? "Actual generated salary and attendance calculations."
                : "Monthly salary structures retrieved from your database."}
            </p>
          </div>

          {!payrollRun ? (
            <button
              className="payroll-preview-btn"
              onClick={() => {
                setErrorMessage("");
                setShowConfirmation(true);
              }}
              disabled={loading || salaryStructures.length === 0}
            >
              <FileText size={17} />
              Generate Payroll
            </button>
          ) : (
            <button
              className="payroll-preview-btn"
              onClick={() => navigate("/payroll/processing")}
            >
              <CheckCircle2 size={17} />
              View Payroll Processing
            </button>
          )}
        </div>

        <div className="payroll-table-filters">
          <div className="payroll-search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search employee..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          >
            <option value="ALL">All Departments</option>
            {departments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="payroll-refresh-btn"
            onClick={loadSalaryStructures}
            disabled={loading || generating}
            title="Refresh salary structures"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        <div className="payroll-generation-table-wrapper">
          <table className="payroll-generation-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Basic Salary</th>
                <th>Allowances</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                {payrollRun && <th>Attendance</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={payrollRun ? 7 : 6}
                    className="payroll-empty-state"
                  >
                    <Loader2 className="payroll-loading-icon" size={20} />
                    Loading salary structures...
                  </td>
                </tr>
              ) : displayItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={payrollRun ? 7 : 6}
                    className="payroll-empty-state"
                  >
                    No employee records found.
                  </td>
                </tr>
              ) : (
                displayItems.map((item) => {
                  const employee = "employee" in item
                    ? item.employee
                    : null;

                  const payrollItem = item as PayrollItem;

                  const name = employee
                    ? `${employee.firstName} ${employee.lastName}`.trim()
                    : payrollItem.employeeName;

                  const employeeNumber = employee
                    ? employee.employeeNumber
                    : payrollItem.employeeNumber;

                  const departmentName = employee
                    ? getDepartmentName(employee.departmentId)
                    : payrollItem.departmentName || "Unassigned";

                  const basic = getNumber(item.basicSalary);
                  const hra = getNumber(item.hra);
                  const transport = getNumber(item.transportAllowance);
                  const otherAllowances = getNumber(item.otherAllowances);

                  const gross = "grossSalary" in item
                    ? getNumber(item.grossSalary)
                    : basic + hra + transport + otherAllowances;

                  const deductions = "totalDeductions" in item
                    ? getNumber(item.totalDeductions)
                    : getNumber(item.pf) +
                      getNumber(item.professionalTax) +
                      getNumber(item.otherDeductions);

                  const net = "netSalary" in item
                    ? getNumber(item.netSalary)
                    : gross - deductions;

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="payroll-employee-cell">
                          <div className="payroll-avatar">
                            {name.charAt(0)}
                          </div>
                          <div>
                            <strong>{name}</strong>
                            <span>{employeeNumber}</span>
                            <small>{departmentName}</small>
                          </div>
                        </div>
                      </td>

                      <td>{formatCurrency(basic)}</td>
                      <td>
                        {formatCurrency(
                          hra + transport + otherAllowances
                        )}
                      </td>
                      <td className="payroll-gross-value">
                        {formatCurrency(gross)}
                      </td>
                      <td>{formatCurrency(deductions)}</td>
                      <td className="payroll-net-value">
                        {formatCurrency(net)}
                      </td>

                      {payrollRun && (
                        <td>
                          <span>
                            {payrollItem.payableDays}/
                            {payrollItem.workingDays} days
                          </span>
                          <small>
                            {" "}
                            ({payrollItem.presentDays} present,{" "}
                            {payrollItem.halfDays} half,{" "}
                            {payrollItem.absentDays} absent)
                          </small>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="payroll-table-footer">
          Showing {displayItems.length} of{" "}
          {payrollRun ? generatedItems.length : salaryStructures.length}{" "}
          employees
        </div>
      </div>

      {showConfirmation && (
        <div
          className="payroll-modal-overlay"
          onClick={() => !generating && setShowConfirmation(false)}
        >
          <div
            className="payroll-preview-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payroll-modal-header">
              <div>
                <h2>Generate Payroll</h2>
                <p>
                  {monthName} {year}
                </p>
              </div>

              <button
                onClick={() => setShowConfirmation(false)}
                disabled={generating}
              >
                <X size={20} />
              </button>
            </div>

            <div className="payroll-preview-content">
              <div className="preview-summary-row">
                <span>Total Employees</span>
                <strong>{salaryStructures.length}</strong>
              </div>

              <div className="preview-summary-row">
                <span>Monthly Gross Salary</span>
                <strong>{formatCurrency(totals.gross)}</strong>
              </div>

              <div className="preview-summary-row">
                <span>Monthly Deductions</span>
                <strong>{formatCurrency(totals.deductions)}</strong>
              </div>

              <div className="preview-net-total">
                <span>Monthly Net Salary</span>
                <strong>{formatCurrency(totals.net)}</strong>
              </div>

              <p className="payroll-demo-warning">
                Payroll will be calculated using the attendance records for
                this month. This action creates a payroll run and cannot be
                repeated for the same month.
              </p>
            </div>

            <div className="payroll-modal-actions">
              <button
                className="payroll-cancel-btn"
                onClick={() => setShowConfirmation(false)}
                disabled={generating}
              >
                Cancel
              </button>

              <button
                className="payroll-confirm-btn"
                onClick={handleGenerate}
                disabled={generating}
              >
                {generating ? (
                  <>
                    <Loader2 size={17} className="payroll-loading-icon" />
                    Generating...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />
                    Confirm & Generate
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeneratePayroll;
