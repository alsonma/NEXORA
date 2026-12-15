
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Edit,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Designations.css";

type Department = {
  id: string;
  name: string;
};

type Designation = {
  id: string;
  name: string;
  code: string;
  departmentId?: string | null;
  department?: Department | null;
  level: number;
  description?: string | null;
  status?: string;
  createdAt?: string;
};

type DesignationForm = {
  name: string;
  code: string;
  departmentId: string;
  level: string;
  description: string;
};

const initialForm: DesignationForm = {
  name: "",
  code: "",
  departmentId: "",
  level: "1",
  description: "",
};

function Designations() {
  const navigate = useNavigate();

  const [designations, setDesignations] = useState<Designation[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDesignation, setEditingDesignation] =
    useState<Designation | null>(null);
  const [form, setForm] = useState<DesignationForm>(initialForm);

  const fetchDesignations = async () => {
    try {
      setLoading(true);

      const response = await api.get("/designations");
      setDesignations(response.data.data || []);
    } catch (error) {
      console.error("Failed to load designations:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await api.get("/departments");
      setDepartments(response.data.data || []);
    } catch (error) {
      console.error("Failed to load departments:", error);
    }
  };

  useEffect(() => {
    fetchDesignations();
    fetchDepartments();
  }, []);

  const filteredDesignations = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return designations;

    return designations.filter((designation) => {
      const departmentName =
        designation.department?.name ||
        departments.find(
          (department) =>
            department.id === designation.departmentId
        )?.name ||
        "";

      return (
        designation.name.toLowerCase().includes(value) ||
        designation.code.toLowerCase().includes(value) ||
        departmentName.toLowerCase().includes(value) ||
        designation.description?.toLowerCase().includes(value)
      );
    });
  }, [designations, departments, search]);

  const openAddModal = () => {
    setEditingDesignation(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEditModal = (designation: Designation) => {
    setEditingDesignation(designation);

    setForm({
      name: designation.name,
      code: designation.code,
      departmentId: designation.departmentId || "",
      level: String(designation.level || 1),
      description: designation.description || "",
    });

    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingDesignation(null);
    setForm(initialForm);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim() || !form.code.trim()) {
      alert("Please enter designation name and code.");
      return;
    }

    const level = Number(form.level);

    if (!Number.isInteger(level) || level < 1 || level > 10) {
      alert("Designation level must be between 1 and 10.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      departmentId: form.departmentId || undefined,
      level,
      description: form.description.trim() || undefined,
    };

    try {
      setSaving(true);

      if (editingDesignation) {
        await api.put(
          `/designations/${editingDesignation.id}`,
          {
            ...payload,
            departmentId: form.departmentId || null,
          }
        );
      } else {
        await api.post("/designations", payload);
      }

      setModalOpen(false);
      setEditingDesignation(null);
      setForm(initialForm);

      await fetchDesignations();
    } catch (error: any) {
      console.error("Designation save failed:", error);

      alert(
        error.response?.data?.message ||
          "Failed to save designation. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (designation: Designation) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${designation.name}?`
    );

    if (!confirmed) return;

    try {
      await api.patch(
        `/designations/${designation.id}/deactivate`
      );

      await fetchDesignations();
    } catch (error: any) {
      console.error("Designation deactivation failed:", error);

      alert(
        error.response?.data?.message ||
          "Failed to deactivate designation."
      );
    }
  };

  const getDepartmentName = (designation: Designation) => {
    return (
      designation.department?.name ||
      departments.find(
        (department) =>
          department.id === designation.departmentId
      )?.name ||
      "Not assigned"
    );
  };

  return (
    <div className="designations-page">
      <div className="designations-container">
        <div className="designations-header">
          <div>
            <button
              className="designation-back-button"
              onClick={() => navigate("/dashboard")}
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </button>

            <span className="designations-eyebrow">
              ORGANIZATION MANAGEMENT
            </span>

            <h1>Designations</h1>

            <p>
              Manage job titles, designation levels and departments.
            </p>
          </div>

          <button
            className="designation-add-button"
            onClick={openAddModal}
          >
            <Plus size={18} />
            Add Designation
          </button>
        </div>

        <div className="designations-stats">
          <div className="designation-stat-card">
            <div className="designation-stat-icon">
              <BriefcaseBusiness size={21} />
            </div>

            <div>
              <span>Total Designations</span>
              <h2>{designations.length}</h2>
            </div>
          </div>
        </div>

        <div className="designations-content">
          <div className="designations-toolbar">
            <div>
              <h2>All Designations</h2>
              <p>View and manage your organization's job titles.</p>
            </div>

            <div className="designation-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search designations..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div className="designations-table-wrapper">
            <table className="designations-table">
              <thead>
                <tr>
                  <th>Designation</th>
                  <th>Code</th>
                  <th>Department</th>
                  <th>Level</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="designation-empty">
                      Loading designations...
                    </td>
                  </tr>
                ) : filteredDesignations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="designation-empty">
                      No designations found.
                    </td>
                  </tr>
                ) : (
                  filteredDesignations.map((designation) => (
                    <tr key={designation.id}>
                      <td>
                        <div className="designation-name-cell">
                          <div className="designation-avatar">
                            <BriefcaseBusiness size={17} />
                          </div>

                          <strong>{designation.name}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="designation-code">
                          {designation.code}
                        </span>
                      </td>

                      <td>{getDepartmentName(designation)}</td>

                      <td>
                        <span className="designation-level">
                          Level {designation.level}
                        </span>
                      </td>

                      <td className="designation-description">
                        {designation.description || "—"}
                      </td>

                      <td>
                        <div className="designation-actions">
                          <button
                            className="designation-edit-action"
                            title="Edit"
                            onClick={() =>
                              openEditModal(designation)
                            }
                          >
                            <Edit size={16} />
                          </button>

                          <button
                            className="designation-delete-action"
                            title="Deactivate"
                            onClick={() =>
                              handleDeactivate(designation)
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="designations-footer">
            Showing {filteredDesignations.length} of{" "}
            {designations.length} designations
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="designation-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="designation-modal">
            <div className="designation-modal-header">
              <div>
                <h2>
                  {editingDesignation
                    ? "Edit Designation"
                    : "Add Designation"}
                </h2>

                <p>
                  Enter the designation information below.
                </p>
              </div>

              <button
                type="button"
                className="designation-modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="designation-form-grid">
                <div className="designation-form-group">
                  <label>Designation Name *</label>

                  <input
                    type="text"
                    placeholder="e.g. Software Engineer"
                    value={form.name}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        name: event.target.value,
                      })
                    }
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="designation-form-group">
                  <label>Designation Code *</label>

                  <input
                    type="text"
                    placeholder="e.g. SE"
                    value={form.code}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        code: event.target.value,
                      })
                    }
                    minLength={2}
                    maxLength={20}
                    required
                  />
                </div>

                <div className="designation-form-group">
                  <label>Department</label>

                  <select
                    value={form.departmentId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        departmentId: event.target.value,
                      })
                    }
                  >
                    <option value="">No department assigned</option>

                    {departments.map((department) => (
                      <option
                        key={department.id}
                        value={department.id}
                      >
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="designation-form-group">
                  <label>Designation Level *</label>

                  <select
                    value={form.level}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        level: event.target.value,
                      })
                    }
                    required
                  >
                    {Array.from({ length: 10 }, (_, index) => (
                      <option
                        key={index + 1}
                        value={String(index + 1)}
                      >
                        Level {index + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="designation-form-group designation-full-width">
                  <label>Description</label>

                  <textarea
                    placeholder="Enter designation description..."
                    value={form.description}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        description: event.target.value,
                      })
                    }
                    maxLength={500}
                    rows={4}
                  />
                </div>
              </div>

              <div className="designation-modal-footer">
                <button
                  type="button"
                  className="designation-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="designation-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingDesignation
                      ? "Update Designation"
                      : "Create Designation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Designations;
