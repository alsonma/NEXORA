import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  createApplication,
  getApplications,
  getCandidates,
  getJobOpenings,
  updateApplicationStatus,
  type Candidate,
  type JobOpening,
  type JobApplication,
  type CreateApplicationInput,
} from "../../services/recruitmentService.ts";
import "./ApplicationManagement.css";

const applicationStatuses = [
  "APPLIED",
  "SCREENING",
  "SHORTLISTED",
  "INTERVIEW",
  "OFFERED",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
] as const;

type ApplicationStatus = (typeof applicationStatuses)[number];

const initialForm: CreateApplicationInput = {
  candidateId: "",
  jobOpeningId: "",
  notes: "",
};

function ApplicationManagement() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [openings, setOpenings] = useState<JobOpening[]>([]);
  const [form, setForm] = useState<CreateApplicationInput>(initialForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

 
const loadData = async () => {
  try {
    setError("");

    const [applicationData, candidateData, openingData] =
      await Promise.all([
        getApplications(),
        getCandidates(),
        getJobOpenings(),
      ]);

    setApplications(applicationData);
    setCandidates(candidateData.data);
    setOpenings(openingData.data);
  } catch (err: any) {
    setError(
      err?.response?.data?.message ||
        err?.message ||
        "Unable to load application data."
    );
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    void loadData();
  }, []);

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase();

    return applications.filter((application) => {
      const candidateName = [
        application.candidate?.firstName,
        application.candidate?.lastName,
      ]
        .filter(Boolean)
        .join(" ");

      const jobTitle = application.jobOpening?.title || "";

      const matchesSearch =
        !term ||
        candidateName.toLowerCase().includes(term) ||
        jobTitle.toLowerCase().includes(term) ||
        application.candidate?.email?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" || application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  const handleFormChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateApplication = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await createApplication(form);

      setForm(initialForm);
      setSuccess("Application created successfully.");
      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to create application."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    applicationId: string,
    status: ApplicationStatus
  ) => {
    try {
      setUpdatingId(applicationId);
      setError("");
      setSuccess("");

      await updateApplicationStatus(applicationId, { status });

      setSuccess("Application status updated successfully.");
      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to update application status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusClass = (status: string) =>
    `application-status status-${status.toLowerCase()}`;

  const statusCount = (status: string) =>
    applications.filter((application) => application.status === status).length;

  return (
    <div className="application-page">
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Recruitment</span>
      </button>
      <div className="application-header">
        <div>
          <span className="application-eyebrow">RECRUITMENT</span>
          <h1>Application Management</h1>
          <p>Manage applications and track candidates through your hiring pipeline.</p>
        </div>

        <div className="application-total">
          <span>Total Applications</span>
          <strong>{applications.length}</strong>
        </div>
      </div>

      {error && <div className="application-alert error">{error}</div>}
      {success && <div className="application-alert success">{success}</div>}

      <section className="application-stats">
        <div className="application-stat">
          <span>Applied</span>
          <strong>{statusCount("APPLIED")}</strong>
        </div>
        <div className="application-stat">
          <span>Screening</span>
          <strong>{statusCount("SCREENING")}</strong>
        </div>
        <div className="application-stat">
          <span>Shortlisted</span>
          <strong>{statusCount("SHORTLISTED")}</strong>
        </div>
        <div className="application-stat">
          <span>Interview</span>
          <strong>{statusCount("INTERVIEW")}</strong>
        </div>
        <div className="application-stat">
          <span>Hired</span>
          <strong>{statusCount("HIRED")}</strong>
        </div>
      </section>

      <section className="application-card">
        <div className="application-section-heading">
          <div>
            <h2>Create Application</h2>
            <p>Select a candidate and the job opening they are applying for.</p>
          </div>
        </div>

        <form
          className="application-form"
          onSubmit={handleCreateApplication}
        >
          <div className="application-form-grid">
            <label>
              Candidate *
              <select
                name="candidateId"
                value={form.candidateId}
                onChange={handleFormChange}
                required
              >
                <option value="">Select candidate</option>
                {candidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.firstName} {candidate.lastName} ({candidate.email})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Job Opening *
              <select
                name="jobOpeningId"
                value={form.jobOpeningId}
                onChange={handleFormChange}
                required
              >
                <option value="">Select job opening</option>
                {openings
                  .filter((opening) => opening.status === "OPEN")
                  .map((opening) => (
                    <option key={opening.id} value={opening.id}>
                      {opening.title} ({opening.code})
                    </option>
                  ))}
              </select>
            </label>
          </div>

          <label className="application-notes-label">
            Notes
            <textarea
              name="notes"
              value={form.notes ?? ""}
              onChange={handleFormChange}
              placeholder="Add notes about this application..."
              rows={3}
            />
          </label>

          <div className="application-form-actions">
            <button
              type="submit"
              disabled={
                saving ||
                candidates.length === 0 ||
                !openings.some((opening) => opening.status === "OPEN")
              }
            >
              {saving ? "Creating..." : "Create Application"}
            </button>
          </div>

          {candidates.length === 0 && (
            <p className="application-hint">
              Add candidates before creating applications.
            </p>
          )}

          {candidates.length > 0 &&
            !openings.some((opening) => opening.status === "OPEN") && (
              <p className="application-hint">
                There are no open job positions available.
              </p>
            )}
        </form>
      </section>

      <section className="application-card">
        <div className="application-list-heading">
          <div>
            <h2>All Applications</h2>
            <p>{filteredApplications.length} application(s) found</p>
          </div>

          <div className="application-filters">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search candidate or job..."
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="ALL">All Statuses</option>
              {applicationStatuses.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="application-empty">Loading applications...</div>
        ) : filteredApplications.length === 0 ? (
          <div className="application-empty">
            No applications found.
          </div>
        ) : (
          <div className="application-table-wrapper">
            <table className="application-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Email</th>
                  <th>Job Opening</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredApplications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <strong>
                        {application.candidate?.firstName || "Unknown"}{" "}
                        {application.candidate?.lastName || ""}
                      </strong>
                    </td>
                    <td>{application.candidate?.email || "—"}</td>
                    <td>{application.jobOpening?.title || "—"}</td>
                    <td>
                      {application.appliedAt
                        ? new Date(application.appliedAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>
                      <select
                        className={getStatusClass(application.status)}
                        value={application.status}
                        disabled={updatingId === application.id}
                        onChange={(event) =>
                          handleStatusChange(
                            application.id,
                            event.target.value as ApplicationStatus
                          )
                        }
                      >
                        {applicationStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replace("_", " ")}
                          </option>
                        ))}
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
}

export default ApplicationManagement;
