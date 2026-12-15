import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  getJobOpenings,
  createJobOpening,
  updateJobOpening,
  type JobOpening,
  type CreateJobOpeningInput
} from "../../services/recruitmentService";
import "./RecruitmentDashboard.css";

const initialForm: CreateJobOpeningInput = {
  title: "",
  code: "",
  description: "",
  requirements: "",
  employmentType: "Full-time",
  vacancies: 1,
  location: "",
  salaryMin: undefined,
  salaryMax: undefined
};

const RecruitmentDashboard = () => {
  const navigate = useNavigate();
  const [openings, setOpenings] = useState<JobOpening[]>([]);
  const [form, setForm] = useState<CreateJobOpeningInput>(initialForm);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOpenings = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await getJobOpenings();
      setOpenings(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Unable to load job openings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOpenings();
  }, []);

  const stats = useMemo(() => ({
    total: openings.length,
    open: openings.filter(item => item.status === "OPEN").length,
    draft: openings.filter(item => item.status === "DRAFT").length,
    onHold: openings.filter(item => item.status === "ON_HOLD").length,
    closed: openings.filter(item => item.status === "CLOSED").length,
    applications: openings.reduce(
      (total, item) => total + (item.applications?.length || 0),
      0
    )
  }), [openings]);

  const filteredOpenings = useMemo(() => {
    return openings.filter(item => {
      const matchesFilter = filter === "ALL" || item.status === filter;
      const term = search.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(term) ||
        item.code.toLowerCase().includes(term) ||
        (item.location || "").toLowerCase().includes(term);

      return matchesFilter && matchesSearch;
    });
  }, [openings, filter, search]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]:
        name === "vacancies" || name === "salaryMin" || name === "salaryMax"
          ? value === "" ? undefined : Number(value)
          : value
    }));
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await createJobOpening(form);

      setForm(initialForm);
      setShowForm(false);
      setSuccess("Job opening created successfully.");
      await loadOpenings();
    } catch (err: any) {
      setError(err.response?.data?.message || "Unable to create job opening.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (opening: JobOpening, status: JobOpening["status"]) => {
    try {
      setError("");
      setSuccess("");

      await updateJobOpening(opening.id, { status });
      setSuccess(`"${opening.title}" status updated.`);
      await loadOpenings();
    } catch (err: any) {
      setError(err.response?.data?.message || "Unable to update job status.");
    }
  };

  return (
    <div className="recruitment-page">
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Recruitment</span>
      </button>
      <header className="recruitment-header">
        <div>
          <span className="recruitment-eyebrow">HUMAN RESOURCES</span>
          <h1>Recruitment Management</h1>
          <p>Manage job openings and monitor your hiring pipeline.</p>
        </div>

        <button
          className="recruitment-primary-btn"
          onClick={() => {
            setError("");
            setSuccess("");
            setShowForm(value => !value);
          }}
        >
          {showForm ? "Close Form" : "+ Create Job Opening"}
        </button>
      </header>

      {error && <div className="recruitment-alert error">{error}</div>}
      {success && <div className="recruitment-alert success">{success}</div>}

      <section className="recruitment-stats">
        <article className="recruitment-stat">
          <span>Total Openings</span>
          <strong>{stats.total}</strong>
        </article>
        <article className="recruitment-stat">
          <span>Open Positions</span>
          <strong>{stats.open}</strong>
        </article>
        <article className="recruitment-stat">
          <span>Drafts</span>
          <strong>{stats.draft}</strong>
        </article>
        <article className="recruitment-stat">
          <span>On Hold</span>
          <strong>{stats.onHold}</strong>
        </article>
        <article className="recruitment-stat">
          <span>Applications</span>
          <strong>{stats.applications}</strong>
        </article>
      </section>

      {showForm && (
        <section className="recruitment-form-card">
          <div className="recruitment-section-heading">
            <h2>Create Job Opening</h2>
            <p>Enter the position details below.</p>
          </div>

          <form onSubmit={handleCreate} className="recruitment-form">
            <label>
              Job Title *
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                minLength={2}
                placeholder="e.g. Software Engineer"
              />
            </label>

            <label>
              Job Code *
              <input
                name="code"
                value={form.code}
                onChange={handleChange}
                required
                placeholder="e.g. JOB-001"
              />
            </label>

            <label>
              Employment Type
              <select
                name="employmentType"
                value={form.employmentType || ""}
                onChange={handleChange}
              >
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
                <option>Internship</option>
                <option>Temporary</option>
              </select>
            </label>

            <label>
              Vacancies *
              <input
                type="number"
                name="vacancies"
                min="1"
                value={form.vacancies}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Location
              <input
                name="location"
                value={form.location || ""}
                onChange={handleChange}
                placeholder="e.g. Kochi"
              />
            </label>

            <label>
              Minimum Salary
              <input
                type="number"
                name="salaryMin"
                min="0"
                value={form.salaryMin ?? ""}
                onChange={handleChange}
              />
            </label>

            <label>
              Maximum Salary
              <input
                type="number"
                name="salaryMax"
                min="0"
                value={form.salaryMax ?? ""}
                onChange={handleChange}
              />
            </label>

            <label>
              Opening Date
              <input
                type="date"
                name="openingDate"
                value={form.openingDate || ""}
                onChange={handleChange}
              />
            </label>

            <label>
              Closing Date
              <input
                type="date"
                name="closingDate"
                value={form.closingDate || ""}
                onChange={handleChange}
              />
            </label>

            <label className="recruitment-full-width">
              Job Description
              <textarea
                name="description"
                value={form.description || ""}
                onChange={handleChange}
                rows={3}
              />
            </label>

            <label className="recruitment-full-width">
              Requirements
              <textarea
                name="requirements"
                value={form.requirements || ""}
                onChange={handleChange}
                rows={3}
              />
            </label>

            <div className="recruitment-form-actions">
              <button
                type="button"
                className="recruitment-secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="recruitment-primary-btn"
                disabled={saving}
              >
                {saving ? "Saving..." : "Create Opening"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="recruitment-list-card">
        <div className="recruitment-section-heading">
          <h2>Job Openings</h2>
          <p>View and manage your organization's vacancies.</p>
        </div>

        <div className="recruitment-toolbar">
          <input
            className="recruitment-search"
            placeholder="Search title, code or location..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />

          <select
            className="recruitment-filter"
            value={filter}
            onChange={event => setFilter(event.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="OPEN">Open</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        {loading ? (
          <div className="recruitment-empty">Loading job openings...</div>
        ) : filteredOpenings.length === 0 ? (
          <div className="recruitment-empty">No job openings found.</div>
        ) : (
          <div className="recruitment-table-wrapper">
            <table className="recruitment-table">
              <thead>
                <tr>
                  <th>Position</th>
                  <th>Code</th>
                  <th>Employment</th>
                  <th>Location</th>
                  <th>Vacancies</th>
                  <th>Applications</th>
                  <th>Status</th>
                  <th>Change Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredOpenings.map(opening => (
                  <tr key={opening.id}>
                    <td>
                      <strong>{opening.title}</strong>
                      <small>{opening.description || "No description"}</small>
                    </td>
                    <td>{opening.code}</td>
                    <td>{opening.employmentType || "—"}</td>
                    <td>{opening.location || "—"}</td>
                    <td>{opening.vacancies}</td>
                    <td>{opening.applications?.length || 0}</td>
                    <td>
                      <span className={`recruitment-status ${opening.status.toLowerCase()}`}>
                        {opening.status.replace("_", " ")}
                      </span>
                    </td>
                    <td>
                      <select
                        className="recruitment-row-select"
                        value={opening.status}
                        onChange={event =>
                          changeStatus(opening, event.target.value as JobOpening["status"])
                        }
                      >
                        <option value="DRAFT">Draft</option>
                        <option value="OPEN">Open</option>
                        <option value="ON_HOLD">On Hold</option>
                        <option value="CLOSED">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default RecruitmentDashboard;
