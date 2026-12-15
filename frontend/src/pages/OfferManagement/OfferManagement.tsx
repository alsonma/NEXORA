import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  getJobOffers,
  getApplications,
  createJobOffer,
  updateJobOffer,
  deleteJobOffer,
  type JobOffer,
  type JobApplication,
} from "../../services/recruitmentService";
import "./OfferManagement.css";

type OfferStatus = "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED" | "EXPIRED";

type OfferForm = {
  applicationId: string;
  proposedSalary: string;
  currency: string;
  offerDate: string;
  joiningDate: string;
  expiryDate: string;
  remarks: string;
};

const initialForm: OfferForm = {
  applicationId: "",
  proposedSalary: "",
  currency: "INR",
  offerDate: new Date().toISOString().slice(0, 10),
  joiningDate: "",
  expiryDate: "",
  remarks: "",
};

const statusOptions: OfferStatus[] = [
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "DECLINED",
  "EXPIRED",
];

function formatDate(value?: string | null) {
  if (!value) return "Not specified";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getCandidateName(application?: JobApplication) {
  const candidate = application?.candidate;

  if (!candidate) return "Candidate";

  return `${candidate.firstName} ${candidate.lastName}`.trim();
}

function getPosition(application?: JobApplication) {
  return application?.jobOpening?.title || "Position not available";
}

export default function OfferManagement() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);

  const [form, setForm] = useState<OfferForm>(initialForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingOffer, setEditingOffer] = useState<JobOffer | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [offerData, applicationData] = await Promise.all([
        getJobOffers(),
        getApplications(),
      ]);

      setOffers(offerData);
      setApplications(applicationData);
    } catch (err: any) {
      setError(err?.message || "Failed to load offer data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const availableApplications = useMemo(() => {
    const existingApplicationIds = new Set(
      offers.map((offer) => offer.applicationId)
    );

    return applications.filter(
      (application) =>
        !existingApplicationIds.has(application.id) &&
        !["HIRED", "REJECTED", "WITHDRAWN"].includes(application.status)
    );
  }, [applications, offers]);

  const filteredOffers = useMemo(() => {
    const query = search.toLowerCase().trim();

    return offers.filter((offer) => {
      const candidateName = getCandidateName(offer.application).toLowerCase();
      const position = getPosition(offer.application).toLowerCase();

      const matchesSearch =
        !query ||
        candidateName.includes(query) ||
        position.includes(query) ||
        offer.applicationId.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || offer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [offers, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: offers.length,
      sent: offers.filter((offer) => offer.status === "SENT").length,
      accepted: offers.filter((offer) => offer.status === "ACCEPTED").length,
      pending: offers.filter(
        (offer) => offer.status === "DRAFT" || offer.status === "SENT"
      ).length,
    }),
    [offers]
  );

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

  const resetForm = () => {
    setForm(initialForm);
    setEditingOffer(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingOffer) {
        await updateJobOffer(editingOffer.id, {
          proposedSalary: Number(form.proposedSalary),
          currency: form.currency,
          joiningDate: form.joiningDate || undefined,
          expiryDate: form.expiryDate || undefined,
          remarks: form.remarks || undefined,
        });

        setSuccess("Offer updated successfully.");
      } else {
        await createJobOffer({
          applicationId: form.applicationId,
          proposedSalary: Number(form.proposedSalary),
          currency: form.currency,
          offerDate: form.offerDate || undefined,
          joiningDate: form.joiningDate || undefined,
          expiryDate: form.expiryDate || undefined,
          remarks: form.remarks || undefined,
        });

        setSuccess("Job offer created successfully.");
      }

      resetForm();
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Unable to save the job offer.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (offer: JobOffer) => {
    setEditingOffer(offer);

    setForm({
      applicationId: offer.applicationId,
      proposedSalary: String(offer.proposedSalary),
      currency: offer.currency || "INR",
      offerDate: offer.offerDate
        ? new Date(offer.offerDate).toISOString().slice(0, 10)
        : "",
      joiningDate: offer.joiningDate
        ? new Date(offer.joiningDate).toISOString().slice(0, 10)
        : "",
      expiryDate: offer.expiryDate
        ? new Date(offer.expiryDate).toISOString().slice(0, 10)
        : "",
      remarks: offer.remarks || "",
    });

    setSuccess("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStatusChange = async (
    offerId: string,
    status: OfferStatus
  ) => {
    try {
      setError("");
      setSuccess("");

      await updateJobOffer(offerId, { status });

      setSuccess(`Offer status changed to ${status}.`);
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Unable to update offer status.");
    }
  };
  const handleDelete = async (offer: JobOffer) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the offer for ${offer.application?.candidate?.firstName || "this candidate"
      }?`
    );

    if (!confirmed) return;

    try {
      await deleteJobOffer(offer.id);
      setSuccess("Job offer deleted successfully");
      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Failed to delete job offer"
      );
    }
  };

  return (
    <div className="offer-page">
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Recruitment</span>
      </button>
      <div className="offer-header">
        <div>
          <span className="offer-eyebrow">RECRUITMENT</span>
          <h1>Job Offer Management</h1>
          <p>Create, manage, and track candidate job offers.</p>
        </div>

        <button
          className="offer-refresh-btn"
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {error && <div className="offer-alert offer-alert-error">{error}</div>}
      {success && (
        <div className="offer-alert offer-alert-success">{success}</div>
      )}

      <section className="offer-stats">
        <div className="offer-stat-card">
          <span>Total Offers</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="offer-stat-card">
          <span>Sent</span>
          <strong>{stats.sent}</strong>
        </div>
        <div className="offer-stat-card">
          <span>Accepted</span>
          <strong>{stats.accepted}</strong>
        </div>
        <div className="offer-stat-card">
          <span>Pending</span>
          <strong>{stats.pending}</strong>
        </div>
      </section>

      <section className="offer-form-section">
        <div className="offer-section-heading">
          <div>
            <h2>{editingOffer ? "Edit Job Offer" : "Create Job Offer"}</h2>
            <p>
              {editingOffer
                ? "Update the selected offer details."
                : "Prepare a new offer for an existing candidate."}
            </p>
          </div>

          {editingOffer && (
            <button
              type="button"
              className="offer-cancel-btn"
              onClick={resetForm}
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form className="offer-form" onSubmit={handleSubmit}>
          {!editingOffer && (
            <div className="offer-field offer-field-full">
              <label htmlFor="applicationId">Candidate / Job Application *</label>
              <select
                id="applicationId"
                name="applicationId"
                value={form.applicationId}
                onChange={handleFormChange}
                required
              >
                <option value="">Select an application</option>
                {availableApplications.map((application) => (
                  <option key={application.id} value={application.id}>
                    {getCandidateName(application)} — {getPosition(application)}
                  </option>
                ))}
              </select>

              {availableApplications.length === 0 && (
                <small>
                  No eligible applications are currently available for an offer.
                </small>
              )}
            </div>
          )}

          <div className="offer-field">
            <label htmlFor="proposedSalary">Proposed Salary *</label>
            <input
              id="proposedSalary"
              name="proposedSalary"
              type="number"
              min="0"
              step="0.01"
              value={form.proposedSalary}
              onChange={handleFormChange}
              placeholder="e.g. 600000"
              required
            />
          </div>

          <div className="offer-field">
            <label htmlFor="currency">Currency *</label>
            <select
              id="currency"
              name="currency"
              value={form.currency}
              onChange={handleFormChange}
              required
            >
              <option value="INR">INR — Indian Rupee</option>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
            </select>
          </div>

          <div className="offer-field">
            <label htmlFor="offerDate">Offer Date</label>
            <input
              id="offerDate"
              name="offerDate"
              type="date"
              value={form.offerDate}
              onChange={handleFormChange}
              disabled={!!editingOffer}
            />
          </div>

          <div className="offer-field">
            <label htmlFor="joiningDate">Joining Date</label>
            <input
              id="joiningDate"
              name="joiningDate"
              type="date"
              value={form.joiningDate}
              onChange={handleFormChange}
            />
          </div>

          <div className="offer-field">
            <label htmlFor="expiryDate">Offer Expiry Date</label>
            <input
              id="expiryDate"
              name="expiryDate"
              type="date"
              value={form.expiryDate}
              onChange={handleFormChange}
            />
          </div>

          <div className="offer-field offer-field-full">
            <label htmlFor="remarks">Remarks</label>
            <textarea
              id="remarks"
              name="remarks"
              rows={3}
              value={form.remarks}
              onChange={handleFormChange}
              placeholder="Add offer notes or additional details..."
            />
          </div>

          <div className="offer-form-actions offer-field-full">
            <button
              type="submit"
              className="offer-primary-btn"
              disabled={saving || (!editingOffer && availableApplications.length === 0)}
            >
              {saving
                ? "Saving..."
                : editingOffer
                  ? "Update Offer"
                  : "Create Offer"}
            </button>

            <button
              type="button"
              className="offer-secondary-btn"
              onClick={resetForm}
            >
              Clear
            </button>
          </div>
        </form>
      </section>

      <section className="offer-list-section">
        <div className="offer-section-heading">
          <div>
            <h2>All Job Offers</h2>
            <p>Review and manage candidate offers.</p>
          </div>
          <span className="offer-result-count">
            {filteredOffers.length} offers
          </span>
        </div>

        <div className="offer-toolbar">
          <input
            type="search"
            placeholder="Search candidate, position, or application..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All Statuses</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="offer-empty-state">Loading job offers...</div>
        ) : filteredOffers.length === 0 ? (
          <div className="offer-empty-state">
            <h3>No job offers found</h3>
            <p>Create an offer or change your search filters.</p>
          </div>
        ) : (
          <div className="offer-table-wrapper">
            <table className="offer-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Position</th>
                  <th>Salary</th>
                  <th>Offer Date</th>
                  <th>Joining Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredOffers.map((offer) => (
                  <tr key={offer.id}>
                    <td>
                      <strong>{getCandidateName(offer.application)}</strong>
                      <small>{offer.applicationId}</small>
                    </td>
                    <td>{getPosition(offer.application)}</td>
                    <td className="offer-salary">
                      {offer.currency}{" "}
                      {Number(offer.proposedSalary).toLocaleString("en-IN")}
                    </td>
                    <td>{formatDate(offer.offerDate)}</td>
                    <td>{formatDate(offer.joiningDate)}</td>
                    <td>
                      <span
                        className={`offer-status offer-status-${offer.status.toLowerCase()}`}
                      >
                        {offer.status.replace("_", " ")}
                      </span>
                    </td>
                    <td>
                      <div className="offer-actions">
                        <button
                          type="button"
                          className="offer-edit-btn"
                          onClick={() => handleEdit(offer)}
                        >
                          Edit
                        </button>
                        <button
                          className="offer-edit-btn"
                          onClick={() => handleDelete(offer)}
                        >
                          Delete
                        </button>

                        <select
                          aria-label={`Change status for ${getCandidateName(offer.application)}`}
                          value={offer.status}
                          onChange={(event) =>
                            void handleStatusChange(
                              offer.id,
                              event.target.value as OfferStatus
                            )
                          }
                        >
                          {statusOptions.map((status) => (
                            <option key={status} value={status}>
                              {status.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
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
