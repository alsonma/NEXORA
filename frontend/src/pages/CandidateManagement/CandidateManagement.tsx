import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  createCandidate,
  getCandidates,
  type Candidate,
  type CreateCandidateInput,
} from "../../services/recruitmentService.ts";
import "./CandidateManagement.css";

const initialForm: CreateCandidateInput = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  source: "",
  currentCompany: "",
  currentPosition: "",
  resumeStorageKey: "",
};

function CandidateManagement() {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [form, setForm] = useState<CreateCandidateInput>(initialForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCandidates = async () => {
    try {
      setError("");
      const response = await getCandidates();
      setCandidates(response.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to load candidates."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCandidates();
  }, []);

  const filteredCandidates = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return candidates;

    return candidates.filter((candidate) =>
      [
        candidate.firstName,
        candidate.lastName,
        candidate.email,
        candidate.phone,
        candidate.currentCompany,
        candidate.currentPosition,
        candidate.source,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [candidates, search]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await createCandidate({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
      });

      setForm(initialForm);
      setSuccess("Candidate added successfully.");
      await loadCandidates();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to add candidate."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="candidate-page">
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Recruitment</span>
      </button>
      <div className="candidate-header">
        <div>
          <span className="candidate-eyebrow">RECRUITMENT</span>
          <h1>Candidate Management</h1>
          <p>Manage your candidate database and contact information.</p>
        </div>

        <div className="candidate-total">
          <span>Total Candidates</span>
          <strong>{candidates.length}</strong>
        </div>
      </div>

      {error && <div className="candidate-alert error">{error}</div>}
      {success && <div className="candidate-alert success">{success}</div>}

      <section className="candidate-card">
        <div className="candidate-section-heading">
          <div>
            <h2>Add Candidate</h2>
            <p>Enter the candidate's basic information.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="candidate-form">
          <div className="candidate-form-grid">
            <label>
              First Name *
              <input
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                placeholder="First name"
                required
              />
            </label>

            <label>
              Last Name *
              <input
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                placeholder="Last name"
                required
              />
            </label>

            <label>
              Email *
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="candidate@example.com"
                required
              />
            </label>

            <label>
              Phone
              <input
                name="phone"
                value={form.phone ?? ""}
                onChange={handleChange}
                placeholder="Phone number"
              />
            </label>

            <label>
              Current Company
              <input
                name="currentCompany"
                value={form.currentCompany ?? ""}
                onChange={handleChange}
                placeholder="Company name"
              />
            </label>

            <label>
              Current Position
              <input
                name="currentPosition"
                value={form.currentPosition ?? ""}
                onChange={handleChange}
                placeholder="Job title"
              />
            </label>

            <label>
              Candidate Source
              <input
                name="source"
                value={form.source ?? ""}
                onChange={handleChange}
                placeholder="LinkedIn, Referral, Website..."
              />
            </label>

            <label>
              Resume Storage Key
              <input
                name="resumeStorageKey"
                value={form.resumeStorageKey ?? ""}
                onChange={handleChange}
                placeholder="Optional storage key"
              />
            </label>
          </div>

          <div className="candidate-form-actions">
            <button type="submit" disabled={saving}>
              {saving ? "Adding Candidate..." : "Add Candidate"}
            </button>
          </div>
        </form>
      </section>

      <section className="candidate-card">
        <div className="candidate-list-heading">
          <div>
            <h2>All Candidates</h2>
            <p>{filteredCandidates.length} candidate(s) found</p>
          </div>

          <input
            className="candidate-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search candidates..."
          />
        </div>

        {loading ? (
          <div className="candidate-empty">Loading candidates...</div>
        ) : filteredCandidates.length === 0 ? (
          <div className="candidate-empty">
            No candidates found. Add a candidate to get started.
          </div>
        ) : (
          <div className="candidate-table-wrapper">
            <table className="candidate-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Current Position</th>
                  <th>Company</th>
                  <th>Source</th>
                </tr>
              </thead>

              <tbody>
                {filteredCandidates.map((candidate) => (
                  <tr key={candidate.id}>
                    <td>
                      <strong>
                        {candidate.firstName} {candidate.lastName}
                      </strong>
                    </td>
                    <td>{candidate.email}</td>
                    <td>{candidate.phone || "—"}</td>
                    <td>{candidate.currentPosition || "—"}</td>
                    <td>{candidate.currentCompany || "—"}</td>
                    <td>{candidate.source || "—"}</td>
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

export default CandidateManagement;
