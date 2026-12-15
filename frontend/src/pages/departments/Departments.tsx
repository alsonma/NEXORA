
import { useCallback, useEffect, useState } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Building2,
    X,
    RefreshCw,
    ArrowLeft,
} from "lucide-react";
import api from "../../services/api";
import "./Departments.css";
import { useNavigate } from "react-router-dom";

type Department = {
    id: string;
    name: string;
    code: string;
    description?: string | null;
    status?: string;
    createdAt?: string;
};

type DepartmentForm = {
    name: string;
    code: string;
    description: string;
};

const initialForm: DepartmentForm = {
    name: "",
    code: "",
    description: "",
};

function Departments() {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingDepartment, setEditingDepartment] =
        useState<Department | null>(null);
    const [form, setForm] = useState<DepartmentForm>(initialForm);
    const [error, setError] = useState("");

    const fetchDepartments = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/departments");
            setDepartments(response.data.data || []);
        } catch (err) {
            console.error("Failed to fetch departments:", err);
            setError("Unable to load departments. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDepartments();
    }, [fetchDepartments]);

    const filteredDepartments = departments.filter((department) => {
        const searchValue = search.toLowerCase();

        return (
            department.name.toLowerCase().includes(searchValue) ||
            department.code.toLowerCase().includes(searchValue) ||
            (department.description || "").toLowerCase().includes(searchValue)
        );
    });

    const openAddModal = () => {
        setEditingDepartment(null);
        setForm(initialForm);
        setError("");
        setModalOpen(true);
    };

    const openEditModal = (department: Department) => {
        setEditingDepartment(department);
        setForm({
            name: department.name,
            code: department.code,
            description: department.description || "",
        });
        setError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        setEditingDepartment(null);
        setForm(initialForm);
        setError("");
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");

            const payload = {
                name: form.name.trim(),
                code: form.code.trim(),
                description: form.description.trim() || undefined,
            };

            if (editingDepartment) {
                await api.put(
                    `/departments/${editingDepartment.id}`,
                    payload
                );
            } else {
                await api.post("/departments", payload);
            }

            setModalOpen(false);
            setEditingDepartment(null);
            setForm(initialForm);

            await fetchDepartments();
        } catch (err: any) {
            console.error("Department save failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to save department. Please check your details."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDeactivate = async (department: Department) => {
        const confirmed = window.confirm(
            `Are you sure you want to deactivate ${department.name}?`
        );

        if (!confirmed) return;

        try {
            await api.patch(
                `/departments/${department.id}/deactivate`
            );

            await fetchDepartments();
        } catch (err: any) {
            console.error("Department deactivation failed:", err);

            window.alert(
                err.response?.data?.message ||
                "Unable to deactivate department."
            );
        }
    };

    return (
        <div className="departments-page">

            <div className="departments-header">
                <div>
                    <button
                        className="page-back-button"
                        onClick={() => navigate("/dashboard")}
                    >
                        <ArrowLeft size={18} />
                        Back to Dashboard
                    </button><br />
                    <span className="departments-eyebrow">
                        ORGANIZATION MANAGEMENT
                    </span>
                    <h1>Departments</h1>
                    <p>
                        Manage your organization's departments and structure.
                    </p>
                </div>

                <button
                    className="department-add-button"
                    onClick={openAddModal}
                >
                    <Plus size={19} />
                    Add Department
                </button>
            </div>

            <section className="department-stats">
                <div className="department-stat-card">
                    <div className="department-stat-icon">
                        <Building2 size={23} />
                    </div>
                    <div>
                        <span>Total Departments</span>
                        <h2>{departments.length}</h2>
                    </div>
                </div>

                <div className="department-stat-card">
                    <div className="department-stat-icon">
                        <RefreshCw size={23} />
                    </div>
                    <div>
                        <span>Displayed Departments</span>
                        <h2>{filteredDepartments.length}</h2>
                    </div>
                </div>
            </section>

            <section className="department-table-card">
                <div className="department-toolbar">
                    <div>
                        <h3>All Departments</h3>
                        <p>View and manage department records</p>
                    </div>

                    <div className="department-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search departments..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                {error && !modalOpen && (
                    <div className="department-error">
                        {error}
                        <button onClick={fetchDepartments}>Retry</button>
                    </div>
                )}

                <div className="department-table-wrapper">
                    <table className="department-table">
                        <thead>
                            <tr>
                                <th>Department</th>
                                <th>Department Code</th>
                                <th>Description</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="department-empty">
                                        Loading departments...
                                    </td>
                                </tr>
                            ) : filteredDepartments.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="department-empty">
                                        <Building2 size={30} />
                                        <strong>No departments found</strong>
                                        <span>
                                            Add a department or change your search.
                                        </span>
                                    </td>
                                </tr>
                            ) : (
                                filteredDepartments.map((department) => (
                                    <tr key={department.id}>
                                        <td>
                                            <div className="department-name-cell">
                                                <div className="department-avatar">
                                                    {department.name
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>
                                                <strong>{department.name}</strong>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="department-code">
                                                {department.code}
                                            </span>
                                        </td>

                                        <td className="department-description">
                                            {department.description || "—"}
                                        </td>

                                        <td>
                                            {department.createdAt
                                                ? new Date(
                                                    department.createdAt
                                                ).toLocaleDateString("en-IN")
                                                : "—"}
                                        </td>

                                        <td>
                                            <div className="department-actions">
                                                <button
                                                    className="department-edit-action"
                                                    title="Edit department"
                                                    onClick={() =>
                                                        openEditModal(department)
                                                    }
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    className="department-delete-action"
                                                    title="Deactivate department"
                                                    onClick={() =>
                                                        handleDeactivate(department)
                                                    }
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="department-table-footer">
                    Showing {filteredDepartments.length} of {departments.length} departments
                </div>
            </section>

            {modalOpen && (
                <div
                    className="department-modal-overlay"
                    onClick={closeModal}
                >
                    <div
                        className="department-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="department-modal-header">
                            <div>
                                <h2>
                                    {editingDepartment
                                        ? "Edit Department"
                                        : "Add Department"}
                                </h2>
                                <p>
                                    {editingDepartment
                                        ? "Update department information."
                                        : "Enter the details of the new department."}
                                </p>
                            </div>

                            <button
                                className="department-modal-close"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="department-form-group">
                                <label>Department Name *</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Human Resources"
                                    minLength={2}
                                    maxLength={100}
                                    required
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            name: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="department-form-group">
                                <label>Department Code *</label>
                                <input
                                    type="text"
                                    placeholder="e.g. HR"
                                    minLength={2}
                                    maxLength={20}
                                    required
                                    value={form.code}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            code: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="department-form-group">
                                <label>Description</label>
                                <textarea
                                    placeholder="Enter department description..."
                                    maxLength={500}
                                    rows={4}
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            description: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            {error && (
                                <div className="department-error">
                                    {error}
                                </div>
                            )}

                            <div className="department-modal-actions">
                                <button
                                    type="button"
                                    className="department-cancel-button"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="department-save-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingDepartment
                                            ? "Save Changes"
                                            : "Create Department"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Departments;
