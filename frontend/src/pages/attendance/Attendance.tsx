
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Edit,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Attendance.css";

type Employee = {
  id: string;
  employeeNumber?: string;
  firstName: string;
  lastName: string;
  email?: string;
};

type AttendanceStatus = "PRESENT" | "LATE" | "HALF_DAY" | "ABSENT";

type AttendanceRecord = {
  id: string;
  employeeId: string;
  dateKey?: string;
  date?: string;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  status: AttendanceStatus;
  remarks?: string | null;
  employee?: Employee;
};

type AttendanceForm = {
  employeeId: string;
  date: string;
  checkInTime: string;
  checkOutTime: string;
  status: string;
  remarks: string;
};

type EditForm = {
  checkInAt: string;
  checkOutAt: string;
  status: AttendanceStatus;
  remarks: string;
};

const initialForm: AttendanceForm = {
  employeeId: "",
  date: new Date().toLocaleDateString("en-CA"),
  checkInTime: "",
  checkOutTime: "",
  status: "",
  remarks: "",
};

const statusOptions: AttendanceStatus[] = [
  "PRESENT",
  "LATE",
  "HALF_DAY",
  "ABSENT",
];

const formatTime = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateTimeLocal = (value?: string | null) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const getEmployeeName = (record: AttendanceRecord) => {
  if (!record.employee) return record.employeeId;

  return `${record.employee.firstName} ${record.employee.lastName}`;
};

function Attendance() {
  const navigate = useNavigate();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [summary, setSummary] = useState({
    present: 0,
    late: 0,
    halfDay: 0,
    absent: 0,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [form, setForm] = useState<AttendanceForm>(initialForm);
  const [editingRecord, setEditingRecord] =
    useState<AttendanceRecord | null>(null);

  const [editForm, setEditForm] = useState<EditForm>({
    checkInAt: "",
    checkOutAt: "",
    status: "PRESENT",
    remarks: "",
  });

  const fetchEmployees = useCallback(async () => {
    try {
      const response = await api.get("/employees", {
        params: {
          page: 1,
          limit: 100,
        },
      });

      setEmployees(response.data.data || []);
    } catch (error) {
      console.error("Failed to load employees:", error);
    }
  }, []);

  const fetchSummary = useCallback(async () => {
    try {
      const response = await api.get("/attendance/dashboard");
      const data = response.data.data || response.data;

      setSummary({
        present: Number(data.presentToday ?? data.present ?? 0),
        late: Number(data.lateToday ?? data.late ?? 0),
        halfDay: Number(data.halfDayToday ?? data.halfDay ?? 0),
        absent: Number(data.absentToday ?? data.absent ?? 0),
      });
    } catch (error) {
      console.error("Failed to load attendance summary:", error);
    }
  }, []);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get("/attendance", {
        params: {
          page,
          limit: 10,
          ...(from && { from }),
          ...(to && { to }),
          ...(statusFilter && { status: statusFilter }),
          ...(employeeFilter && { employeeId: employeeFilter }),
        },
      });

      const data = response.data.data || [];

      setRecords(data);

      const pagination = response.data.pagination || {};

      setTotalPages(
        Math.max(1, Number(pagination.totalPages || 1))
      );

      setTotalRecords(
        Number(
          pagination.totalRecords ??
            pagination.totalAttendance ??
            pagination.totalEmployees ??
            data.length
        )
      );
    } catch (error) {
      console.error("Failed to load attendance records:", error);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [page, from, to, statusFilter, employeeFilter]);

  useEffect(() => {
    fetchEmployees();
    fetchSummary();
  }, [fetchEmployees, fetchSummary]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const filteredRecords = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return records;

    return records.filter((record) => {
      const employeeName = getEmployeeName(record).toLowerCase();
      const employeeNumber =
        record.employee?.employeeNumber?.toLowerCase() || "";

      return (
        employeeName.includes(value) ||
        employeeNumber.includes(value) ||
        record.status.toLowerCase().includes(value)
      );
    });
  }, [records, search]);

  const resetFilters = () => {
    setSearch("");
    setFrom("");
    setTo("");
    setStatusFilter("");
    setEmployeeFilter("");
    setPage(1);
  };

  const openAddModal = () => {
    setForm({
      ...initialForm,
      date: new Date().toLocaleDateString("en-CA"),
    });

    setModalOpen(true);
  };

  const closeAddModal = () => {
    if (saving) return;

    setModalOpen(false);
    setForm(initialForm);
  };

  const handleManualSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!form.employeeId || !form.date) {
      alert("Please select an employee and date.");
      return;
    }

    if (form.checkOutTime && !form.checkInTime) {
      alert("Check-in time is required when check-out time is provided.");
      return;
    }

    if (
      form.checkInTime &&
      form.checkOutTime &&
      form.checkOutTime <= form.checkInTime
    ) {
      alert("Check-out time must be later than check-in time.");
      return;
    }

    const payload = {
      employeeId: form.employeeId,
      date: form.date,
      ...(form.checkInTime && {
        checkInTime: form.checkInTime,
      }),
      ...(form.checkOutTime && {
        checkOutTime: form.checkOutTime,
      }),
      ...(form.status && { status: form.status }),
      ...(form.remarks.trim() && {
        remarks: form.remarks.trim(),
      }),
    };

    try {
      setSaving(true);

      await api.post("/attendance/manual", payload);

      setModalOpen(false);
      setForm(initialForm);

      await Promise.all([fetchRecords(), fetchSummary()]);

      alert("Attendance recorded successfully.");
    } catch (error: any) {
      console.error("Manual attendance failed:", error);

      alert(
        error.response?.data?.message ||
          "Failed to record attendance."
      );
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (record: AttendanceRecord) => {
    setEditingRecord(record);

    setEditForm({
      checkInAt: toDateTimeLocal(record.checkInAt),
      checkOutAt: toDateTimeLocal(record.checkOutAt),
      status: record.status,
      remarks: record.remarks || "",
    });

    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    if (saving) return;

    setEditModalOpen(false);
    setEditingRecord(null);
  };

  const handleEditSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!editingRecord) return;

    if (
      editForm.checkInAt &&
      editForm.checkOutAt &&
      new Date(editForm.checkOutAt) <=
        new Date(editForm.checkInAt)
    ) {
      alert("Check-out must be later than check-in.");
      return;
    }

    const payload = {
      checkInAt: editForm.checkInAt
        ? new Date(editForm.checkInAt).toISOString()
        : null,
      checkOutAt: editForm.checkOutAt
        ? new Date(editForm.checkOutAt).toISOString()
        : null,
      status: editForm.status,
      remarks: editForm.remarks.trim() || null,
    };

    try {
      setSaving(true);

      await api.patch(
        `/attendance/${editingRecord.id}`,
        payload
      );

      setEditModalOpen(false);
      setEditingRecord(null);

      await Promise.all([fetchRecords(), fetchSummary()]);

      alert("Attendance updated successfully.");
    } catch (error: any) {
      console.error("Attendance update failed:", error);

      alert(
        error.response?.data?.message ||
          "Failed to update attendance."
      );
    } finally {
      setSaving(false);
    }
  };

  const getStatusClass = (status: string) => {
    return status.toLowerCase().replace("_", "-");
  };

  return (
    <div className="attendance-page">
      <div className="attendance-container">
        <div className="attendance-header">
          <div>
            <button
              className="attendance-back-button"
              onClick={() => navigate("/dashboard")}
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </button>

            <span className="attendance-eyebrow">
              WORKFORCE MANAGEMENT
            </span>

            <h1>Attendance</h1>

            <p>
              Monitor employee attendance, working hours and daily records.
            </p>
          </div>

          <button
            className="attendance-add-button"
            onClick={openAddModal}
          >
            <Plus size={18} />
            Add Attendance
          </button>
        </div>

        <div className="attendance-summary-grid">
          <div className="attendance-summary-card">
            <div className="attendance-summary-icon present-icon">
              <CalendarCheck size={21} />
            </div>
            <div>
              <span>Present Today</span>
              <h2>{summary.present}</h2>
            </div>
          </div>

          <div className="attendance-summary-card">
            <div className="attendance-summary-icon late-icon">
              <Clock3 size={21} />
            </div>
            <div>
              <span>Late Today</span>
              <h2>{summary.late}</h2>
            </div>
          </div>

          <div className="attendance-summary-card">
            <div className="attendance-summary-icon halfday-icon">
              <CalendarCheck size={21} />
            </div>
            <div>
              <span>Half Day Today</span>
              <h2>{summary.halfDay}</h2>
            </div>
          </div>

          <div className="attendance-summary-card">
            <div className="attendance-summary-icon absent-icon">
              <X size={21} />
            </div>
            <div>
              <span>Absent Today</span>
              <h2>{summary.absent}</h2>
            </div>
          </div>
        </div>

        <div className="attendance-content">
          <div className="attendance-toolbar">
            <div>
              <h2>Attendance Records</h2>
              <p>Review and manage employee attendance records.</p>
            </div>

            <div className="attendance-search">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search employee..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div className="attendance-filters">
            <div className="attendance-filter-group">
              <label>From date</label>
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="attendance-filter-group">
              <label>To date</label>
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="attendance-filter-group">
              <label>Employee</label>
              <select
                value={employeeFilter}
                onChange={(event) => {
                  setEmployeeFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Employees</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.firstName} {employee.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="attendance-filter-group">
              <label>Status</label>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            <button
              className="attendance-reset-button"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </div>

          <div className="attendance-table-wrapper">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="attendance-empty">
                      Loading attendance records...
                    </td>
                  </tr>
                ) : filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="attendance-empty">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <div className="attendance-employee-cell">
                          <div className="attendance-employee-avatar">
                            {record.employee?.firstName?.charAt(0) || "E"}
                          </div>
                          <div>
                            <strong>{getEmployeeName(record)}</strong>
                            <span>
                              {record.employee?.employeeNumber || ""}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        {formatDate(record.dateKey || record.date)}
                      </td>

                      <td>{formatTime(record.checkInAt)}</td>

                      <td>{formatTime(record.checkOutAt)}</td>

                      <td>
                        <span
                          className={`attendance-status ${getStatusClass(
                            record.status
                          )}`}
                        >
                          {record.status.replace("_", " ")}
                        </span>
                      </td>

                      <td className="attendance-remarks">
                        {record.remarks || "—"}
                      </td>

                      <td>
                        <button
                          className="attendance-edit-button"
                          title="Edit attendance"
                          onClick={() => openEditModal(record)}
                        >
                          <Edit size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="attendance-pagination">
            <span>
              Page {page} of {totalPages} · {totalRecords} records
            </span>

            <div>
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="attendance-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAddModal();
            }
          }}
        >
          <div className="attendance-modal">
            <div className="attendance-modal-header">
              <div>
                <h2>Add Attendance</h2>
                <p>Manually record employee attendance.</p>
              </div>

              <button
                type="button"
                onClick={closeAddModal}
                disabled={saving}
                className="attendance-modal-close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleManualSubmit}>
              <div className="attendance-form-grid">
                <div className="attendance-form-group full-width">
                  <label>Employee *</label>
                  <select
                    value={form.employeeId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        employeeId: event.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select Employee</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.firstName} {employee.lastName}
                        {employee.employeeNumber
                          ? ` (${employee.employeeNumber})`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="attendance-form-group">
                  <label>Date *</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        date: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="attendance-form-group">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        status: event.target.value,
                      })
                    }
                  >
                    <option value="">Calculate automatically</option>
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="attendance-form-group">
                  <label>Check-in Time</label>
                  <input
                    type="time"
                    value={form.checkInTime}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        checkInTime: event.target.value,
                      })
                    }
                  />
                </div>

                <div className="attendance-form-group">
                  <label>Check-out Time</label>
                  <input
                    type="time"
                    value={form.checkOutTime}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        checkOutTime: event.target.value,
                      })
                    }
                  />
                </div>

                <div className="attendance-form-group full-width">
                  <label>Remarks</label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    placeholder="Add remarks..."
                    value={form.remarks}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        remarks: event.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="attendance-modal-footer">
                <button
                  type="button"
                  className="attendance-cancel-button"
                  onClick={closeAddModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="attendance-save-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editModalOpen && editingRecord && (
        <div
          className="attendance-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeEditModal();
            }
          }}
        >
          <div className="attendance-modal">
            <div className="attendance-modal-header">
              <div>
                <h2>Edit Attendance</h2>
                <p>{getEmployeeName(editingRecord)}</p>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={saving}
                className="attendance-modal-close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="attendance-form-grid">
                <div className="attendance-form-group full-width">
                  <label>Check-in</label>
                  <input
                    type="datetime-local"
                    value={editForm.checkInAt}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        checkInAt: event.target.value,
                      })
                    }
                  />
                </div>

                <div className="attendance-form-group full-width">
                  <label>Check-out</label>
                  <input
                    type="datetime-local"
                    value={editForm.checkOutAt}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        checkOutAt: event.target.value,
                      })
                    }
                  />
                </div>

                <div className="attendance-form-group full-width">
                  <label>Status *</label>
                  <select
                    value={editForm.status}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        status: event.target.value as AttendanceStatus,
                      })
                    }
                    required
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="attendance-form-group full-width">
                  <label>Remarks</label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={editForm.remarks}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        remarks: event.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="attendance-modal-footer">
                <button
                  type="button"
                  className="attendance-cancel-button"
                  onClick={closeEditModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="attendance-save-button"
                  disabled={saving}
                >
                  {saving ? "Updating..." : "Update Attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Attendance;
