import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Wallet,
  Users,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import "./SalaryStructures.css";

interface Employee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  departmentId?: string | null;
  designationId?: string | null;
  departmentName?: string | null;
  designationName?: string | null;
  department?: { name?: string } | null;
  designation?: { name?: string } | null;
}

interface LookupRecord {
  id: string;
  name?: string;
  departmentName?: string;
  designationName?: string;
}

interface SalaryApiRecord {
  id: string;
  employeeId: string;
  basicSalary: number | string;
  hra: number | string;
  transportAllowance: number | string;
  otherAllowances: number | string;
  pf: number | string;
  professionalTax: number | string;
  otherDeductions: number | string;
  currency?: string;
  effectiveFrom?: string;
  employee?: Employee;
}

interface SalaryStructure {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  department: string;
  designation: string;
  basicSalary: number;
  hra: number;
  transportAllowance: number;
  otherAllowances: number;
  pf: number;
  professionalTax: number;
  otherDeductions: number;
  currency: string;
  effectiveFrom?: string;
}

interface SalaryForm {
  employeeId: string;
  basicSalary: number;
  hra: number;
  transportAllowance: number;
  otherAllowances: number;
  pf: number;
  professionalTax: number;
  otherDeductions: number;
}

const emptyForm: SalaryForm = {
  employeeId: "",
  basicSalary: 0,
  hra: 0,
  transportAllowance: 0,
  otherAllowances: 0,
  pf: 0,
  professionalTax: 0,
  otherDeductions: 0,
};

const formatCurrency = (amount: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

const toNumber = (value: number | string | null | undefined) =>
  Number(value ?? 0) || 0;

const getGrossSalary = (record: SalaryForm | SalaryStructure) =>
  record.basicSalary +
  record.hra +
  record.transportAllowance +
  record.otherAllowances;

const getTotalDeductions = (record: SalaryForm | SalaryStructure) =>
  record.pf + record.professionalTax + record.otherDeductions;

const getNetSalary = (record: SalaryForm | SalaryStructure) =>
  getGrossSalary(record) - getTotalDeductions(record);

const getResponseData = (response: any): any => response?.data?.data ?? response?.data;

const getArray = (response: any): any[] => {
  const data = getResponseData(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.employees)) return data.employees;
  if (Array.isArray(data?.departments)) return data.departments;
  if (Array.isArray(data?.designations)) return data.designations;
  if (Array.isArray(data?.records)) return data.records;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const mapSalaryRecord = (
  record: SalaryApiRecord,
  employeeDetails?: Employee,
): SalaryStructure => {
  // The salary API may include a partial employee object. Merge it with
  // the full employee list so departmentId/designationId are not lost.
  const employee: Employee | undefined = employeeDetails || record.employee
    ? {
        ...(employeeDetails ?? {} as Employee),
        ...(record.employee ?? {}),
        departmentId:
          record.employee?.departmentId ?? employeeDetails?.departmentId,
        designationId:
          record.employee?.designationId ?? employeeDetails?.designationId,
        department:
          record.employee?.department ?? employeeDetails?.department,
        designation:
          record.employee?.designation ?? employeeDetails?.designation,
        departmentName:
          record.employee?.departmentName ?? employeeDetails?.departmentName,
        designationName:
          record.employee?.designationName ?? employeeDetails?.designationName,
      }
    : undefined;
  const fullName = [employee?.firstName, employee?.lastName]
    .filter(Boolean)
    .join(" ");

  return {
    id: record.id,
    employeeId: record.employeeId,
    employeeNumber: employee?.employeeNumber ?? record.employeeId,
    employeeName: fullName || employee?.email || "Employee",
    department:
      employee?.department?.name || employee?.departmentName || "—",
    designation:
      employee?.designation?.name || employee?.designationName || "—",
    basicSalary: toNumber(record.basicSalary),
    hra: toNumber(record.hra),
    transportAllowance: toNumber(record.transportAllowance),
    otherAllowances: toNumber(record.otherAllowances),
    pf: toNumber(record.pf),
    professionalTax: toNumber(record.professionalTax),
    otherDeductions: toNumber(record.otherDeductions),
    currency: record.currency || "INR",
    effectiveFrom: record.effectiveFrom,
  };
};

function SalaryStructures() {
  const navigate = useNavigate();

  const [structures, setStructures] = useState<SalaryStructure[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SalaryStructure | null>(null);
  const [form, setForm] = useState<SalaryForm>(emptyForm);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPageData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Departments.tsx uses GET /departments and reads response.data.data.
      // Use that exact endpoint/response shape here as well.
      const [salaryResponse, employeeResponse, departmentResponse, designationResponse] =
        await Promise.all([
          api.get("/payroll/salary-structures", {
            params: { page: 1, limit: 100 },
          }),
          api.get("/employees", {
            params: { page: 1, limit: 100 },
          }),
          api.get("/departments"),
          api.get("/designations").catch(() => null),
        ]);

      const salaryRows = getArray(salaryResponse) as SalaryApiRecord[];
      const employeeRows = getArray(employeeResponse) as Employee[];
      const departmentRows = getArray(departmentResponse) as LookupRecord[];
      const designationRows = getArray(designationResponse) as LookupRecord[];

      const departmentNames = new Map<string, string>();
      departmentRows.forEach((department) => {
        const name = department.name || department.departmentName;
        if (department.id && name) {
          departmentNames.set(String(department.id), name);
        }
      });

      const designationNames = new Map<string, string>();
      designationRows.forEach((designation) => {
        const name = designation.name || designation.designationName;
        if (designation.id && name) {
          designationNames.set(String(designation.id), name);
        }
      });

      const enrichedEmployees = employeeRows
        .filter((employee) => employee && employee.id)
        .map((employee) => ({
          ...employee,
          departmentName:
            employee.department?.name ||
            employee.departmentName ||
            departmentNames.get(String(employee.departmentId ?? "")) ||
            null,
          designationName:
            employee.designation?.name ||
            employee.designationName ||
            designationNames.get(String(employee.designationId ?? "")) ||
            null,
        }));

      const employeesById = new Map(
        enrichedEmployees.map((employee) => [String(employee.id), employee]),
      );

      setStructures(
        salaryRows.map((record) =>
          mapSalaryRecord(
            record,
            employeesById.get(String(record.employeeId)),
          ),
        ),
      );
      setEmployees(enrichedEmployees);
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          "Unable to load salary structures. Please refresh and try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPageData();
  }, [loadPageData]);

  const filteredStructures = useMemo(() => {
    const value = search.toLowerCase().trim();
    if (!value) return structures;

    return structures.filter(
      (record) =>
        record.employeeName.toLowerCase().includes(value) ||
        record.employeeNumber.toLowerCase().includes(value) ||
        record.department.toLowerCase().includes(value) ||
        record.designation.toLowerCase().includes(value),
    );
  }, [structures, search]);

  const totalGross = structures.reduce(
    (sum, record) => sum + getGrossSalary(record),
    0,
  );
  const totalNet = structures.reduce(
    (sum, record) => sum + getNetSalary(record),
    0,
  );

  const assignedEmployeeIds = useMemo(
    () => new Set(structures.map((record) => record.employeeId)),
    [structures],
  );

  const availableEmployees = useMemo(
    () =>
      employees.filter(
        (employee) =>
          !assignedEmployeeIds.has(employee.id) ||
          employee.id === editingRecord?.employeeId,
      ),
    [employees, assignedEmployeeIds, editingRecord],
  );

  const openAddModal = () => {
    setEditingRecord(null);
    setForm(emptyForm);
    setNotice("");
    setModalOpen(true);
  };

  const openEditModal = (record: SalaryStructure) => {
    setEditingRecord(record);
    setForm({
      employeeId: record.employeeId,
      basicSalary: record.basicSalary,
      hra: record.hra,
      transportAllowance: record.transportAllowance,
      otherAllowances: record.otherAllowances,
      pf: record.pf,
      professionalTax: record.professionalTax,
      otherDeductions: record.otherDeductions,
    });
    setNotice("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingRecord(null);
    setForm(emptyForm);
  };

  const updateField = (field: keyof SalaryForm, value: string | number) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice("");
    setError("");

    if (!form.employeeId) {
      setNotice("Please select an employee.");
      return;
    }
    if (form.basicSalary <= 0) {
      setNotice("Basic salary must be greater than zero.");
      return;
    }
    if (getTotalDeductions(form) > getGrossSalary(form)) {
      setNotice("Total deductions cannot exceed gross salary.");
      return;
    }

    const payload = {
      basicSalary: form.basicSalary,
      hra: form.hra,
      transportAllowance: form.transportAllowance,
      otherAllowances: form.otherAllowances,
      pf: form.pf,
      professionalTax: form.professionalTax,
      otherDeductions: form.otherDeductions,
      currency: "INR",
    };

    setSaving(true);
    try {
      if (editingRecord) {
        await api.patch(
          `/payroll/salary-structures/employee/${encodeURIComponent(
            editingRecord.employeeId,
          )}`,
          payload,
        );
        setNotice("Salary structure updated successfully.");
      } else {
        await api.post("/payroll/salary-structures", {
          ...payload,
          employeeId: form.employeeId,
        });
        setNotice("Salary structure saved successfully.");
      }

      setModalOpen(false);
      setEditingRecord(null);
      setForm(emptyForm);
      await loadPageData();
    } catch (requestError) {
      setNotice(
        getErrorMessage(
          requestError,
          "Unable to save the salary structure. Please try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (record: SalaryStructure) => {
    const confirmed = window.confirm(
      `Delete the salary structure for ${record.employeeName}?`,
    );
    if (!confirmed) return;

    setError("");
    setNotice("");
    try {
      await api.delete(
        `/payroll/salary-structures/employee/${encodeURIComponent(
          record.employeeId,
        )}`,
      );
      setNotice("Salary structure deleted successfully.");
      await loadPageData();
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          "Unable to delete the salary structure. Please try again.",
        ),
      );
    }
  };

  const renderNumberField = (
    label: string,
    field: keyof Omit<SalaryForm, "employeeId">,
    required = false,
  ) => (
    <div className="salary-form-field" key={field}>
      <label htmlFor={field}>
        {label} {required && <span>*</span>}
      </label>
      <input
        id={field}
        type="number"
        min="0"
        step="0.01"
        required={required}
        value={form[field]}
        onChange={(event) =>
          updateField(field, Math.max(0, Number(event.target.value)))
        }
      />
    </div>
  );

  return (
    <div className="salary-structures-page">
      <div className="salary-page-header">
        <div className="salary-page-heading">
          <button
            className="salary-back-button"
            onClick={() => navigate("/payroll")}
            title="Back to Payroll"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1>Salary Structures</h1>
            <p>Manage employee earnings and salary deductions.</p>
          </div>
        </div>

        <div className="salary-header-actions">
          <button
            className="salary-back-button"
            onClick={() => void loadPageData()}
            title="Refresh salary structures"
            disabled={loading}
          >
            <RefreshCw size={17} />
          </button>
          <button
            className="salary-add-button"
            onClick={openAddModal}
            disabled={loading}
          >
            <Plus size={18} />
            Add Salary Structure
          </button>
        </div>
      </div>

      {(notice || error) && (
        <div className="salary-notice">
          <span>{error || notice}</span>
          <button
            onClick={() => {
              setNotice("");
              setError("");
            }}
            aria-label="Close message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div className="salary-summary-grid">
        <div className="salary-summary-card">
          <div className="salary-summary-icon purple">
            <Users size={21} />
          </div>
          <div>
            <span>Total Employees</span>
            <h2>{structures.length}</h2>
          </div>
        </div>
        <div className="salary-summary-card">
          <div className="salary-summary-icon blue">
            <Wallet size={21} />
          </div>
          <div>
            <span>Total Gross Salary</span>
            <h2>{formatCurrency(totalGross)}</h2>
          </div>
        </div>
        <div className="salary-summary-card">
          <div className="salary-summary-icon green">
            <TrendingUp size={21} />
          </div>
          <div>
            <span>Total Net Salary</span>
            <h2>{formatCurrency(totalNet)}</h2>
          </div>
        </div>
      </div>

      <div className="salary-content-card">
        <div className="salary-content-header">
          <div>
            <h2>Employee Salary Details</h2>
            <p>View and manage saved salary structures.</p>
          </div>
        </div>

        <div className="salary-search-wrapper">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by employee name, ID, department or designation..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="salary-table-wrapper">
          <table className="salary-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Basic Salary</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="salary-empty">
                    Loading salary structures...
                  </td>
                </tr>
              ) : filteredStructures.length > 0 ? (
                filteredStructures.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <div className="salary-employee">
                        <div className="salary-avatar">
                          {record.employeeName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{record.employeeName}</strong>
                          <span>{record.employeeNumber}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="salary-department">
                        <strong>{record.department}</strong>
                        <span>{record.designation}</span>
                      </div>
                    </td>
                    <td>{formatCurrency(record.basicSalary, record.currency)}</td>
                    <td>{formatCurrency(getGrossSalary(record), record.currency)}</td>
                    <td className="salary-deduction">
                      {formatCurrency(getTotalDeductions(record), record.currency)}
                    </td>
                    <td className="salary-net">
                      {formatCurrency(getNetSalary(record), record.currency)}
                    </td>
                    <td>
                      <div className="salary-actions">
                        <button
                          className="salary-edit-button"
                          onClick={() => openEditModal(record)}
                          title="Edit salary structure"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="salary-delete-button"
                          onClick={() => void deleteRecord(record)}
                          title="Delete salary structure"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="salary-empty">
                    {search
                      ? "No salary structures match your search."
                      : "No salary structures have been saved yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="salary-table-footer">
          Showing {filteredStructures.length} of {structures.length} saved salary structures
        </div>
      </div>

      {modalOpen && (
        <div className="salary-modal-overlay" onClick={closeModal}>
          <div
            className="salary-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="salary-modal-header">
              <div>
                <h2>
                  {editingRecord ? "Edit Salary Structure" : "Add Salary Structure"}
                </h2>
                <p>Select an employee and enter salary details.</p>
              </div>
              <button
                className="salary-modal-close"
                onClick={closeModal}
                type="button"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="salary-form-section">
                <h3>Employee Information</h3>
                <div className="salary-form-grid">
                  <div className="salary-form-field">
                    <label htmlFor="employeeId">Employee *</label>
                    <select
                      id="employeeId"
                      value={form.employeeId}
                      onChange={(event) =>
                        updateField("employeeId", event.target.value)
                      }
                      required
                      disabled={Boolean(editingRecord) || saving}
                    >
                      <option value="">Select an employee</option>
                      {availableEmployees.map((employee) => (
                        <option key={employee.id} value={employee.id}>
                          {employee.employeeNumber} — {employee.firstName} {employee.lastName}
                        </option>
                      ))}
                    </select>
                    {!editingRecord && availableEmployees.length === 0 && (
                      <small>
                        All loaded employees already have a salary structure, or no employees were returned.
                      </small>
                    )}
                  </div>
                  {editingRecord && (
                    <div className="salary-form-field">
                      <label>Employee ID</label>
                      <input value={editingRecord.employeeNumber} disabled />
                    </div>
                  )}
                </div>
              </div>

              <div className="salary-form-section">
                <h3>Earnings</h3>
                <div className="salary-form-grid">
                  {renderNumberField("Basic Salary", "basicSalary", true)}
                  {renderNumberField("House Rent Allowance", "hra")}
                  {renderNumberField("Transport Allowance", "transportAllowance")}
                  {renderNumberField("Other Allowances", "otherAllowances")}
                </div>
              </div>

              <div className="salary-form-section">
                <h3>Deductions</h3>
                <div className="salary-form-grid">
                  {renderNumberField("Provident Fund", "pf")}
                  {renderNumberField("Professional Tax", "professionalTax")}
                  {renderNumberField("Other Deductions", "otherDeductions")}
                </div>
              </div>

              <div className="salary-calculation-preview">
                <div>
                  <span>Gross Salary</span>
                  <strong>{formatCurrency(getGrossSalary(form))}</strong>
                </div>
                <div>
                  <span>Total Deductions</span>
                  <strong>{formatCurrency(getTotalDeductions(form))}</strong>
                </div>
                <div className="salary-preview-net">
                  <span>Net Salary</span>
                  <strong>{formatCurrency(getNetSalary(form))}</strong>
                </div>
              </div>

              <div className="salary-form-actions">
                <button
                  type="button"
                  className="salary-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="salary-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingRecord
                      ? "Save Changes"
                      : "Save Salary Structure"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SalaryStructures;
