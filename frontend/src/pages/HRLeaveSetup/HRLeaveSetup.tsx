import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

import {
  getLeaveTypes,
  createLeaveType,
  updateLeaveType,
  deactivateLeaveType,
  allocateLeaveBalance,
  type LeaveType,
  type CreateLeaveType
} from "../../services/leaveService.ts";

import "./HRLeaveSetup.css";

interface Employee {
  id: string;
  employeeNumber?: string;
  firstName: string;
  lastName: string;
  email?: string;
}

const API_URL = "http://localhost:5000/api";

const getHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
  "Content-Type": "application/json"
});

const extractArray = (response: any): any[] => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;

  const candidates = [
    response?.data?.employees,
    response?.employees,
    response?.data?.data,
    response?.data?.leaveTypes,
    response?.leaveTypes
  ];

  return candidates.find(Array.isArray) || [];
};

const emptyType: CreateLeaveType = {
  name: "",
  code: "",
  description: "",
  paid: true,
  daysPerYear: 12,
  carryForward: false
};

const HRLeaveSetup = () => {
  const navigate = useNavigate();
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [typeForm, setTypeForm] = useState<CreateLeaveType>(emptyType);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [allocation, setAllocation] = useState({
    employeeId: "",
    leaveTypeId: "",
    year: new Date().getFullYear(),
    allocatedDays: 12
  });

  const [loading, setLoading] = useState(true);
  const [savingType, setSavingType] = useState(false);
  const [savingAllocation, setSavingAllocation] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [typesResponse, employeesResponse] = await Promise.all([
        getLeaveTypes(),
        axios.get(`${API_URL}/employees`, {
          headers: getHeaders()
        })
      ]);

      setLeaveTypes(extractArray(typesResponse));
      setEmployees(extractArray(employeesResponse.data));
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to load leave setup data. Check your API endpoints and permissions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTypeChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value, type } = event.target;

    setTypeForm(previous => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? (event.target as HTMLInputElement).checked
          : name === "daysPerYear"
            ? Number(value)
            : value
    }));
  };

  const handleCreateOrUpdateType = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    try {
      setSavingType(true);
      setError("");
      setSuccess("");

      if (editingId) {
        await updateLeaveType(editingId, typeForm);
        setSuccess("Leave type updated successfully.");
      } else {
        await createLeaveType(typeForm);
        setSuccess("Leave type created successfully.");
      }

      setTypeForm(emptyType);
      setEditingId(null);

      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to save leave type."
      );
    } finally {
      setSavingType(false);
    }
  };

  const handleEdit = (type: LeaveType) => {
    setEditingId(type.id);

    setTypeForm({
      name: type.name,
      code: type.code,
      description: type.description || "",
      paid: type.paid,
      daysPerYear: Number(type.daysPerYear),
      carryForward: type.carryForward
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeactivate = async (id: string) => {
    if (!window.confirm("Deactivate this leave type?")) return;

    try {
      setError("");
      setSuccess("");

      await deactivateLeaveType(id);

      setSuccess("Leave type deactivated successfully.");
      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to deactivate leave type."
      );
    }
  };

  const handleAllocationChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    setAllocation(previous => ({
      ...previous,
      [name]:
        name === "year" || name === "allocatedDays"
          ? Number(value)
          : value
    }));
  };

  const handleAllocate = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      setSavingAllocation(true);
      setError("");
      setSuccess("");

      await allocateLeaveBalance(allocation);

      setSuccess("Leave balance allocated successfully.");

      setAllocation(previous => ({
        ...previous,
        employeeId: "",
        leaveTypeId: ""
      }));
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to allocate leave balance."
      );
    } finally {
      setSavingAllocation(false);
    }
  };

  if (loading) {
    return <div className="leave-setup-loading">Loading leave setup...</div>;
  }

  return (
    <div className="leave-setup-page">
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Dashboard</span>
      </button>
      <header className="leave-setup-header">
        <div>
          <span>HUMAN RESOURCE MANAGEMENT</span>
          <h1>Leave Setup</h1>
          <p>Configure leave policies and employee allocations.</p>
        </div>

        <button onClick={loadData} className="setup-refresh">
          Refresh
        </button>
      </header>

      {error && <div className="setup-alert error">{error}</div>}
      {success && <div className="setup-alert success">{success}</div>}

      <section className="setup-card">
        <div className="setup-card-heading">
          <div>
            <h2>{editingId ? "Edit Leave Type" : "Create Leave Type"}</h2>
            <p>Configure the leave categories available to employees.</p>
          </div>
        </div>

        <form onSubmit={handleCreateOrUpdateType}>
          <div className="setup-form-grid">
            <div className="setup-field">
              <label>Leave Name</label>
              <input
                name="name"
                value={typeForm.name}
                onChange={handleTypeChange}
                placeholder="Example: Annual Leave"
                required
              />
            </div>

            <div className="setup-field">
              <label>Leave Code</label>
              <input
                name="code"
                value={typeForm.code}
                onChange={handleTypeChange}
                placeholder="Example: ANNUAL"
                required
              />
            </div>

            <div className="setup-field">
              <label>Days Per Year</label>
              <input
                type="number"
                name="daysPerYear"
                min="0.5"
                step="0.5"
                value={typeForm.daysPerYear}
                onChange={handleTypeChange}
                required
              />
            </div>
          </div>

          <div className="setup-field">
            <label>Description</label>
            <textarea
              name="description"
              value={typeForm.description || ""}
              onChange={handleTypeChange}
              placeholder="Describe this leave category..."
              rows={3}
            />
          </div>

          <div className="setup-checkboxes">
            <label>
              <input
                type="checkbox"
                name="paid"
                checked={typeForm.paid}
                onChange={handleTypeChange}
              />
              Paid Leave
            </label>

            <label>
              <input
                type="checkbox"
                name="carryForward"
                checked={typeForm.carryForward}
                onChange={handleTypeChange}
              />
              Allow Carry Forward
            </label>
          </div>

          <div className="setup-form-actions">
            <button
              type="submit"
              className="setup-primary"
              disabled={savingType}
            >
              {savingType
                ? "Saving..."
                : editingId
                  ? "Update Leave Type"
                  : "Create Leave Type"}
            </button>

            {editingId && (
              <button
                type="button"
                className="setup-secondary"
                onClick={() => {
                  setEditingId(null);
                  setTypeForm(emptyType);
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="setup-card">
        <div className="setup-card-heading">
          <div>
            <h2>Leave Types</h2>
            <p>Manage the leave categories configured for your company.</p>
          </div>

          <span className="setup-count">
            {leaveTypes.length} Types
          </span>
        </div>

        <div className="setup-table-wrapper">
          <table className="setup-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Days / Year</th>
                <th>Paid</th>
                <th>Carry Forward</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {leaveTypes.map(type => (
                <tr key={type.id}>
                  <td><strong>{type.name}</strong></td>
                  <td>{type.code}</td>
                  <td>{Number(type.daysPerYear)}</td>
                  <td>{type.paid ? "Yes" : "No"}</td>
                  <td>{type.carryForward ? "Yes" : "No"}</td>
                  <td>
                    <span className="setup-status">
                      {type.status}
                    </span>
                  </td>
                  <td>
                    <div className="setup-row-actions">
                      <button onClick={() => handleEdit(type)}>
                        Edit
                      </button>

                      <button
                        className="deactivate-action"
                        onClick={() => handleDeactivate(type.id)}
                        disabled={type.status.toUpperCase() === "INACTIVE"}
                      >
                        Deactivate
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {leaveTypes.length === 0 && (
                <tr>
                  <td colSpan={7} className="setup-empty">
                    No leave types have been created.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="setup-card">
        <div className="setup-card-heading">
          <div>
            <h2>Allocate Leave Balance</h2>
            <p>Assign annual leave days to an employee.</p>
          </div>
        </div>

        <form onSubmit={handleAllocate}>
          <div className="setup-form-grid">
            <div className="setup-field">
              <label>Employee</label>
              <select
                name="employeeId"
                value={allocation.employeeId}
                onChange={handleAllocationChange}
                required
              >
                <option value="">Select employee</option>

                {employees.map(employee => (
                  <option key={employee.id} value={employee.id}>
                    {employee.employeeNumber
                      ? `${employee.employeeNumber} - `
                      : ""}
                    {employee.firstName} {employee.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="setup-field">
              <label>Leave Type</label>
              <select
                name="leaveTypeId"
                value={allocation.leaveTypeId}
                onChange={handleAllocationChange}
                required
              >
                <option value="">Select leave type</option>

                {leaveTypes
                  .filter(type =>
                    type.status.toUpperCase() === "ACTIVE"
                  )
                  .map(type => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="setup-field">
              <label>Year</label>
              <input
                type="number"
                name="year"
                min="2000"
                max="2100"
                value={allocation.year}
                onChange={handleAllocationChange}
                required
              />
            </div>

            <div className="setup-field">
              <label>Allocated Days</label>
              <input
                type="number"
                name="allocatedDays"
                min="0.5"
                step="0.5"
                value={allocation.allocatedDays}
                onChange={handleAllocationChange}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="setup-primary"
            disabled={
              savingAllocation ||
              employees.length === 0 ||
              leaveTypes.length === 0
            }
          >
            {savingAllocation ? "Allocating..." : "Allocate Leave Balance"}
          </button>

          {employees.length === 0 && (
            <p className="setup-hint">
              No employees were returned by the employee API.
            </p>
          )}
        </form>
      </section>
    </div>
  );
};

export default HRLeaveSetup;
