
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
    UserPlus,
    Copy,
    Check,
    Search,
    Plus,
    Users,
    Pencil,
    UserX,
    ChevronLeft,
    ChevronRight,
    X,
    RefreshCw,
    Filter,
    Mail,
    Phone,
    CalendarDays,
    BriefcaseBusiness,
    Building2,
} from "lucide-react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import api from "../../services/api";
import "./Employees.css";

interface Employee {
    id: string;
    employeeNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    departmentId: string;
    designationId: string;
    branchId?: string | null;
    dateOfJoining: string;
    employmentStatus: string;
    status: string;
    userId?: string | null;
}

interface LookupItem {
    id: string;
    name?: string;
    departmentName?: string;
    designationName?: string;
    [key: string]: unknown;
}

interface Pagination {
    currentPage: number;
    limit: number;
    totalEmployees: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

interface EmployeeForm {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    departmentId: string;
    designationId: string;
    dateOfJoining: string;
    employmentStatus: string;
}

const initialForm: EmployeeForm = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    departmentId: "",
    designationId: "",
    dateOfJoining: "",
    employmentStatus: "probation",
};

const getLookupName = (item: LookupItem) =>
    item.name ||
    item.departmentName ||
    item.designationName ||
    "Unnamed";

function Employees() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [departments, setDepartments] = useState<LookupItem[]>([]);
    const [designations, setDesignations] = useState<LookupItem[]>([]);

    const [invitingEmployeeId, setInvitingEmployeeId] = useState("");
    const [invitationLink, setInvitationLink] = useState("");
    const [invitationEmployee, setInvitationEmployee] =
        useState<Employee | null>(null);
    const [copied, setCopied] = useState(false);

    const [pagination, setPagination] = useState<Pagination>({
        currentPage: 1,
        limit: 10,
        totalEmployees: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
    });

    const [search, setSearch] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] =
        useState<Employee | null>(null);
    const [form, setForm] = useState<EmployeeForm>(initialForm);

    // FETCH EMPLOYEES
    const fetchEmployees = useCallback(async (page = 1) => {
        setLoading(true);
        setError("");

        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: "10",
                sortBy: "createdAt",
                sortOrder: "desc",
            });

            if (search.trim()) {
                params.set("search", search.trim());
            }

            if (departmentFilter) {
                params.set("departmentId", departmentFilter);
            }

            if (statusFilter) {
                params.set("employmentStatus", statusFilter);
            }

            const response = await api.get(
                `/employees?${params.toString()}`
            );

            if (response.data.success) {
                setEmployees(response.data.data || []);
                setPagination(response.data.pagination);
            }
        } catch (err: any) {
            console.error("Employee loading failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load employees."
            );
        } finally {
            setLoading(false);
        }
    }, [search, departmentFilter, statusFilter]);

    // FETCH DEPARTMENTS AND DESIGNATIONS
    const fetchLookups = async () => {
        try {
            const [
                departmentResponse,
                designationResponse
            ] = await Promise.all([
                api.get("/departments"),
                api.get("/designations")
            ]);

            setDepartments(departmentResponse.data.data || []);
            setDesignations(designationResponse.data.data || []);
        } catch (err) {
            console.error("Failed to load employee dropdowns:", err);
        }
    };

    useEffect(() => {
        fetchLookups();
    }, []);

    useEffect(() => {
        fetchEmployees(1);
    }, [fetchEmployees]);

    // OPEN ADD EMPLOYEE MODAL
    const openAddModal = () => {
        setEditingEmployee(null);
        setForm(initialForm);
        setError("");
        setModalOpen(true);
    };

    // OPEN EDIT EMPLOYEE MODAL
    const openEditModal = (employee: Employee) => {
        setEditingEmployee(employee);

        setForm({
            firstName: employee.firstName || "",
            lastName: employee.lastName || "",
            email: employee.email || "",
            phone: employee.phone || "",
            departmentId: employee.departmentId || "",
            designationId: employee.designationId || "",
            dateOfJoining: employee.dateOfJoining
                ? new Date(employee.dateOfJoining)
                    .toISOString()
                    .split("T")[0]
                : "",
            employmentStatus: employee.employmentStatus || "probation",
        });

        setError("");
        setModalOpen(true);
    };

    // CLOSE EMPLOYEE MODAL
    const closeModal = () => {
        setModalOpen(false);
        setEditingEmployee(null);
        setForm(initialForm);
    };

    // HANDLE FORM CHANGES
    const handleFormChange = (
        field: keyof EmployeeForm,
        value: string
    ) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    // CREATE OR UPDATE EMPLOYEE
    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            const payload = {
                ...form,
                dateOfJoining: new Date(
                    `${form.dateOfJoining}T00:00:00`
                ).toISOString(),
            };

            if (editingEmployee) {
                await api.put(
                    `/employees/${editingEmployee.id}`,
                    payload
                );
            } else {
                await api.post("/employees", payload);
            }

            closeModal();

            await fetchEmployees(
                editingEmployee
                    ? pagination.currentPage
                    : 1
            );
        } catch (err: any) {
            console.error("Employee save failed:", err);

            const validationErrors =
                err.response?.data?.errors?.fieldErrors;

            const validationMessage = validationErrors
                ? Object.entries(validationErrors)
                    .map(([field, messages]) =>
                        `${field}: ${(messages as string[]).join(", ")}`
                    )
                    .join("\n")
                : "";

            setError(
                validationMessage ||
                err.response?.data?.message ||
                "Unable to save employee."
            );
        } finally {
            setSaving(false);
        }
    };

    // DEACTIVATE EMPLOYEE
    const handleDeactivate = async (employee: Employee) => {
        const confirmed = window.confirm(
            `Are you sure you want to deactivate ${employee.firstName} ${employee.lastName}?`
        );

        if (!confirmed) return;

        try {
            await api.patch(
                `/employees/${employee.id}/deactivate`
            );

            await fetchEmployees(
                employees.length === 1 && pagination.currentPage > 1
                    ? pagination.currentPage - 1
                    : pagination.currentPage
            );
        } catch (err: any) {
            console.error("Employee deactivation failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to deactivate employee."
            );
        }
    };

    // CREATE EMPLOYEE INVITATION
    const handleInviteEmployee = async (employee: Employee) => {
        setInvitingEmployeeId(employee.id);
        setError("");

        try {
            const response = await api.post("/invitations", {
                employeeId: employee.id,
            });

            const token =
                response.data.data?.developmentOnlyInvitationToken;

            if (!token) {
                throw new Error(
                    "Invitation token was not returned by the server."
                );
            }

            const link =
                `${window.location.origin}/accept-invitation?token=${encodeURIComponent(token)}`;

            setInvitationLink(link);
            setInvitationEmployee(employee);
            setCopied(false);
        } catch (err: any) {
            console.error("Employee invitation failed:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create employee invitation."
            );
        } finally {
            setInvitingEmployeeId("");
        }
    };

    // COPY INVITATION LINK
    const handleCopyInvitationLink = async () => {
        if (!invitationLink) return;

        try {
            await navigator.clipboard.writeText(invitationLink);
            setCopied(true);
        } catch (err) {
            console.error("Copy invitation link failed:", err);

            setError(
                "Unable to copy the invitation link. Please copy it manually."
            );
        }
    };

    // CLOSE INVITATION MODAL
    const closeInvitationModal = () => {
        setInvitationLink("");
        setInvitationEmployee(null);
        setCopied(false);
    };

    // GET DEPARTMENT NAME
    const getDepartmentName = (id: string) =>
        departments.find((item) => item.id === id)
            ? getLookupName(
                departments.find((item) => item.id === id)!
            )
            : "—";

    // GET DESIGNATION NAME
    const getDesignationName = (id: string) =>
        designations.find((item) => item.id === id)
            ? getLookupName(
                designations.find((item) => item.id === id)!
            )
            : "—";

    // FORMAT DATE
    const formatDate = (date: string) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div className="employees-page">

            <button
                className="page-back-button"
                onClick={() => navigate("/dashboard")}
            >
                <ArrowLeft size={18} />
                Back to Dashboard
            </button>

            <div className="employees-heading">
                <div>
                    <span className="employees-eyebrow">
                        WORKSPACE / PEOPLE
                    </span>

                    <h1>Employee Management</h1>

                    <p>
                        Manage your organization's employees and their information.
                    </p>
                </div>

                <button
                    className="add-employee-btn"
                    onClick={openAddModal}
                >
                    <Plus size={19} />
                    Add Employee
                </button>
            </div>

            {/* EMPLOYEE OVERVIEW */}
            <div className="employee-overview">

                <div className="employee-overview-card">
                    <div className="overview-icon blue">
                        <Users size={22} />
                    </div>

                    <div>
                        <span>Total Active Employees</span>
                        <h2>{pagination.totalEmployees}</h2>
                    </div>
                </div>

                <div className="employee-overview-card">
                    <div className="overview-icon purple">
                        <Building2 size={22} />
                    </div>

                    <div>
                        <span>Departments</span>
                        <h2>{departments.length}</h2>
                    </div>
                </div>

                <div className="employee-overview-card">
                    <div className="overview-icon green">
                        <BriefcaseBusiness size={22} />
                    </div>

                    <div>
                        <span>Designations</span>
                        <h2>{designations.length}</h2>
                    </div>
                </div>

            </div>

            {/* EMPLOYEE TABLE */}
            <div className="employee-table-card">

                <div className="employee-table-heading">
                    <div>
                        <h2>All Employees</h2>
                        <p>View and manage employee records</p>
                    </div>

                    <button
                        className="refresh-btn"
                        onClick={() => fetchEmployees(pagination.currentPage)}
                        title="Refresh"
                    >
                        <RefreshCw size={17} />
                    </button>
                </div>

                {/* FILTERS */}
                <div className="employee-filters">

                    <form
                        className="employee-search"
                        onSubmit={(event) => {
                            event.preventDefault();
                            fetchEmployees(1);
                        }}
                    >
                        <Search size={18} />

                        <input
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search name, email or employee ID..."
                        />

                        <button type="submit">Search</button>
                    </form>

                    <div className="employee-filter-select">
                        <Filter size={17} />

                        <select
                            value={departmentFilter}
                            onChange={(event) =>
                                setDepartmentFilter(event.target.value)
                            }
                        >
                            <option value="">All Departments</option>

                            {departments.map((department) => (
                                <option
                                    key={department.id}
                                    value={department.id}
                                >
                                    {getLookupName(department)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="employee-filter-select">
                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                        >
                            <option value="">All Employment Types</option>
                            <option value="probation">Probation</option>
                            <option value="permanent">Permanent</option>
                            <option value="contract">Contract</option>
                            <option value="intern">Intern</option>
                        </select>
                    </div>

                </div>

                {error && (
                    <div className="employee-error">
                        {error}

                        <button onClick={() => setError("")}>
                            <X size={16} />
                        </button>
                    </div>
                )}

                {/* EMPLOYEE TABLE CONTENT */}
                <div className="employee-table-wrapper">
                    <table className="employee-table">

                        <thead>
                            <tr>
                                <th>EMPLOYEE</th>
                                <th>CONTACT</th>
                                <th>DEPARTMENT</th>
                                <th>DESIGNATION</th>
                                <th>JOINING DATE</th>
                                <th>EMPLOYMENT</th>
                                <th>ACCOUNT</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className="employee-message">
                                        <RefreshCw
                                            size={20}
                                            className="loading-icon"
                                        />
                                        Loading employees...
                                    </td>
                                </tr>
                            ) : employees.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="employee-message">
                                        <Users size={28} />

                                        <strong>No employees found</strong>

                                        <span>
                                            Try changing your search or filters.
                                        </span>
                                    </td>
                                </tr>
                            ) : (
                                employees.map((employee) => (
                                    <tr key={employee.id}>

                                        <td>
                                            <div className="employee-identity">
                                                <div className="employee-avatar">
                                                    {employee.firstName
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <div>
                                                    <strong>
                                                        {employee.firstName}{" "}
                                                        {employee.lastName}
                                                    </strong>

                                                    <span>
                                                        {employee.employeeNumber}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="employee-contact">
                                                <span>
                                                    <Mail size={13} />
                                                    {employee.email}
                                                </span>

                                                <span>
                                                    <Phone size={13} />
                                                    {employee.phone}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            {getDepartmentName(employee.departmentId)}
                                        </td>

                                        <td>
                                            {getDesignationName(employee.designationId)}
                                        </td>

                                        <td>
                                            <span className="employee-date">
                                                <CalendarDays size={14} />
                                                {formatDate(employee.dateOfJoining)}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`employment-badge ${employee.employmentStatus}`}
                                            >
                                                {employee.employmentStatus.replace("_", " ")}
                                            </span>
                                        </td>

                                        <td>
                                            {employee.userId ? (
                                                <span className="employee-account-active">
                                                    <Check size={14} />
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="employee-account-pending">
                                                    Not Set Up
                                                </span>
                                            )}
                                        </td>

                                        <td>
                                            <div className="employee-actions">

                                                {!employee.userId && (
                                                    <button
                                                        className="invite-employee-btn"
                                                        onClick={() =>
                                                            handleInviteEmployee(employee)
                                                        }
                                                        disabled={
                                                            invitingEmployeeId === employee.id
                                                        }
                                                        title="Set up employee account"
                                                    >
                                                        {invitingEmployeeId === employee.id ? (
                                                            <RefreshCw
                                                                size={16}
                                                                className="loading-icon"
                                                            />
                                                        ) : (
                                                            <UserPlus size={16} />
                                                        )}
                                                    </button>
                                                )}

                                                <button
                                                    className="edit-employee"
                                                    onClick={() =>
                                                        openEditModal(employee)
                                                    }
                                                    title="Edit employee"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    className="deactivate-employee"
                                                    onClick={() =>
                                                        handleDeactivate(employee)
                                                    }
                                                    title="Deactivate employee"
                                                >
                                                    <UserX size={16} />
                                                </button>

                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>

                    </table>
                </div>

                {/* PAGINATION */}
                <div className="employee-pagination">

                    <span>
                        Showing{" "}
                        {employees.length > 0
                            ? (pagination.currentPage - 1) *
                            pagination.limit + 1
                            : 0}
                        {" – "}
                        {(pagination.currentPage - 1) *
                            pagination.limit +
                            employees.length}
                        {" of "}
                        {pagination.totalEmployees} employees
                    </span>

                    <div>
                        <button
                            disabled={
                                !pagination.hasPreviousPage || loading
                            }
                            onClick={() =>
                                fetchEmployees(pagination.currentPage - 1)
                            }
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <span>
                            Page {pagination.currentPage} of{" "}
                            {Math.max(1, pagination.totalPages)}
                        </span>

                        <button
                            disabled={
                                !pagination.hasNextPage || loading
                            }
                            onClick={() =>
                                fetchEmployees(pagination.currentPage + 1)
                            }
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>

                </div>

            </div>

            {/* ADD / EDIT EMPLOYEE MODAL */}
            {modalOpen && (
                <div
                    className="employee-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="employee-modal">

                        <div className="employee-modal-header">
                            <div>
                                <h2>
                                    {editingEmployee
                                        ? "Edit Employee"
                                        : "Add New Employee"}
                                </h2>

                                <p>
                                    {editingEmployee
                                        ? "Update the employee's information."
                                        : "Enter the employee's details below."}
                                </p>
                            </div>

                            <button
                                className="modal-close-btn"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="employee-form-grid">

                                <label>
                                    First Name *
                                    <input
                                        required
                                        minLength={2}
                                        maxLength={100}
                                        value={form.firstName}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "firstName",
                                                e.target.value
                                            )
                                        }
                                        placeholder="First name"
                                    />
                                </label>

                                <label>
                                    Last Name *
                                    <input
                                        required
                                        maxLength={100}
                                        value={form.lastName}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "lastName",
                                                e.target.value
                                            )
                                        }
                                        placeholder="Last name"
                                    />
                                </label>

                                <label>
                                    Email Address *
                                    <input
                                        type="email"
                                        required
                                        value={form.email}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "email",
                                                e.target.value
                                            )
                                        }
                                        placeholder="employee@company.com"
                                    />
                                </label>

                                <label>
                                    Phone Number *
                                    <input
                                        type="tel"
                                        required
                                        minLength={7}
                                        maxLength={25}
                                        value={form.phone}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "phone",
                                                e.target.value
                                            )
                                        }
                                        placeholder="+91 9876543210"
                                    />
                                </label>

                                <label>
                                    Department *
                                    <select
                                        required
                                        value={form.departmentId}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "departmentId",
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="">
                                            Select department
                                        </option>

                                        {departments.map((item) => (
                                            <option
                                                key={item.id}
                                                value={item.id}
                                            >
                                                {getLookupName(item)}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Designation *
                                    <select
                                        required
                                        value={form.designationId}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "designationId",
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="">
                                            Select designation
                                        </option>

                                        {designations.map((item) => (
                                            <option
                                                key={item.id}
                                                value={item.id}
                                            >
                                                {getLookupName(item)}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Date of Joining *
                                    <input
                                        type="date"
                                        required
                                        value={form.dateOfJoining}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "dateOfJoining",
                                                e.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label className="full-width-field">
                                    Employment Status *
                                    <select
                                        required
                                        value={form.employmentStatus}
                                        onChange={(e) =>
                                            handleFormChange(
                                                "employmentStatus",
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="probation">
                                            Probation
                                        </option>
                                        <option value="permanent">
                                            Permanent
                                        </option>
                                        <option value="contract">
                                            Contract
                                        </option>
                                        <option value="intern">
                                            Intern
                                        </option>
                                    </select>
                                </label>

                            </div>

                            <div className="employee-modal-footer">
                                <button
                                    type="button"
                                    className="cancel-employee-btn"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-employee-btn"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingEmployee
                                            ? "Save Changes"
                                            : "Create Employee"}
                                </button>
                            </div>
                        </form>

                    </div>
                </div>
            )}

            {/* INVITATION LINK MODAL */}
            {invitationLink && invitationEmployee && (
                <div
                    className="employee-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeInvitationModal();
                        }
                    }}
                >
                    <div className="invitation-modal">

                        <div className="invitation-modal-header">
                            <div className="invitation-success-icon">
                                <UserPlus size={25} />
                            </div>

                            <button
                                className="modal-close-btn"
                                onClick={closeInvitationModal}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="invitation-modal-content">
                            <h2>Invitation Link Ready</h2>

                            <p>
                                An account setup invitation has been created
                                for{" "}
                                <strong>
                                    {invitationEmployee.firstName}{" "}
                                    {invitationEmployee.lastName}
                                </strong>.
                            </p>

                            <div className="invitation-employee-details">
                                <span>{invitationEmployee.email}</span>

                                <span>
                                    Employee ID: {invitationEmployee.employeeNumber}
                                </span>
                            </div>

                            <label className="invitation-link-label">
                                Employee Invitation Link
                            </label>

                            <div className="invitation-link-field">
                                <input
                                    type="text"
                                    readOnly
                                    value={invitationLink}
                                    onFocus={(event) =>
                                        event.target.select()
                                    }
                                />

                                <button
                                    onClick={handleCopyInvitationLink}
                                    className={copied ? "copied" : ""}
                                >
                                    {copied ? (
                                        <Check size={17} />
                                    ) : (
                                        <Copy size={17} />
                                    )}

                                    {copied ? "Copied" : "Copy"}
                                </button>
                            </div>

                            <div className="invitation-info">
                                <span>
                                    <Check size={15} />
                                    Invitation expires 24 hours after generation.
                                </span>

                                <span>
                                    <Mail size={15} />
                                    Share this link with the employee manually.
                                </span>
                            </div>

                            <button
                                className="invitation-done-btn"
                                onClick={closeInvitationModal}
                            >
                                Done
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}

export default Employees;
