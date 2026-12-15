
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";

import {
  createInterview,
  getApplications,
  getInterviews,
  updateInterview,
  type Interview,
  type JobApplication,
} from "../../services/recruitmentService.ts";

import {
  getEmployees,
  type Employee,
} from "../../services/employeeService.ts";

import "./InterviewManagement.css";

type InterviewStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

type InterviewForm = {
  applicationId: string;
  interviewerEmployeeId: string;
  scheduledAt: string;
  durationMinutes: number;
  interviewType: string;
  location: string;
  meetingLink: string;
};

const initialForm: InterviewForm = {
  applicationId: "",
  interviewerEmployeeId: "",
  scheduledAt: "",
  durationMinutes: 60,
  interviewType: "Technical",
  location: "",
  meetingLink: "",
};

function InterviewManagement() {
  const navigate = useNavigate();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);

  const [form, setForm] = useState<InterviewForm>(initialForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD INTERVIEWS, APPLICATIONS AND EMPLOYEES
  const loadData = async () => {
    try {
      const [
        interviewData,
        applicationData,
        employeeResponse,
      ] = await Promise.all([
        getInterviews(),
        getApplications(),
        getEmployees(),
      ]);

      setInterviews(interviewData);
      setApplications(applicationData);
      setEmployees(employeeResponse.data);
    } catch (err: any) {
      console.error("Failed to load interview data:", err);

      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to load interview data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  // SEARCH AND FILTER INTERVIEWS
  const filteredInterviews = useMemo(() => {
    const term = search.trim().toLowerCase();

    return interviews.filter((interview) => {
      const candidate = interview.application?.candidate;
      const opening = interview.application?.jobOpening;

      const candidateName = [
        candidate?.firstName,
        candidate?.lastName,
      ]
        .filter(Boolean)
        .join(" ");

      const interviewerName = [
        interview.interviewer?.firstName,
        interview.interviewer?.lastName,
      ]
        .filter(Boolean)
        .join(" ");

      const matchesSearch =
        !term ||
        candidateName.toLowerCase().includes(term) ||
        (candidate?.email || "").toLowerCase().includes(term) ||
        (opening?.title || "").toLowerCase().includes(term) ||
        (interview.interviewType || "").toLowerCase().includes(term) ||
        interviewerName.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" ||
        interview.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [interviews, search, statusFilter]);

  // FORM INPUT HANDLING
  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "durationMinutes"
          ? Number(value)
          : value,
    }));
  };

  // CREATE INTERVIEW
  const handleCreateInterview = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await createInterview({
        applicationId: form.applicationId,

        interviewerEmployeeId:
          form.interviewerEmployeeId || null,

        scheduledAt: new Date(
          form.scheduledAt
        ).toISOString(),

        durationMinutes: form.durationMinutes,
        interviewType: form.interviewType,

        location: form.location.trim() || null,
        meetingLink: form.meetingLink.trim() || null,
      });

      setForm(initialForm);
      setSuccess("Interview scheduled successfully.");

      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to schedule interview."
      );
    } finally {
      setSaving(false);
    }
  };

  // UPDATE INTERVIEW STATUS
  const handleStatusChange = async (
    interviewId: string,
    status: InterviewStatus
  ) => {
    try {
      setUpdatingId(interviewId);
      setError("");
      setSuccess("");

      await updateInterview(interviewId, { status });

      setSuccess("Interview status updated successfully.");

      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to update interview status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // SAVE INTERVIEW FEEDBACK
  const handleFeedbackSave = async (
    interviewId: string,
    feedback: string,
    rating: string
  ) => {
    try {
      setUpdatingId(interviewId);
      setError("");
      setSuccess("");

      await updateInterview(interviewId, {
        feedback,
        rating:
          rating.trim() === ""
            ? null
            : Number(rating),
      });

      setSuccess("Interview feedback saved successfully.");

      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to save interview feedback."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // STATUS COUNTS
  const statusCount = (status: InterviewStatus) =>
    interviews.filter(
      (interview) => interview.status === status
    ).length;

  return (
    <div className="interview-page">

      {/* BACK BUTTON */}
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Recruitment</span>
      </button>

      {/* HEADER */}
      <header className="interview-header">
        <div>
          <span className="interview-eyebrow">
            RECRUITMENT
          </span>

          <h1>Interview Management</h1>

          <p>
            Schedule interviews, manage interview stages,
            and record feedback.
          </p>
        </div>

        <div className="interview-total">
          <span>Total Interviews</span>
          <strong>{interviews.length}</strong>
        </div>
      </header>

      {/* ALERTS */}
      {error && (
        <div className="interview-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="interview-alert success">
          {success}
        </div>
      )}

      {/* STATISTICS */}
      <section className="interview-stats">

        <div className="interview-stat">
          <span>Scheduled</span>
          <strong>
            {statusCount("SCHEDULED")}
          </strong>
        </div>

        <div className="interview-stat">
          <span>Completed</span>
          <strong>
            {statusCount("COMPLETED")}
          </strong>
        </div>

        <div className="interview-stat">
          <span>Cancelled</span>
          <strong>
            {statusCount("CANCELLED")}
          </strong>
        </div>

      </section>

      {/* SCHEDULE INTERVIEW */}
      <section className="interview-card">

        <div className="interview-section-heading">
          <div>
            <h2>Schedule Interview</h2>
            <p>
              Choose an application and enter the interview details.
            </p>
          </div>
        </div>

        <form
          className="interview-form"
          onSubmit={handleCreateInterview}
        >

          <div className="interview-form-grid">

            {/* APPLICATION */}
            <label>
              Candidate / Application *

              <select
                name="applicationId"
                value={form.applicationId}
                onChange={handleChange}
                required
              >
                <option value="">
                  Select application
                </option>

                {applications
                  .filter(
                    (application) =>
                      ![
                        "HIRED",
                        "REJECTED",
                        "WITHDRAWN",
                      ].includes(application.status)
                  )
                  .map((application) => (
                    <option
                      key={application.id}
                      value={application.id}
                    >
                      {application.candidate?.firstName || "Candidate"}{" "}
                      {application.candidate?.lastName || ""} —{" "}
                      {application.jobOpening?.title || "Job opening"}
                    </option>
                  ))}
              </select>
            </label>

            {/* INTERVIEWER DROPDOWN */}
            <label>
              Interviewer

              <select
                name="interviewerEmployeeId"
                value={form.interviewerEmployeeId}
                onChange={handleChange}
              >
                <option value="">
                  Select interviewer (optional)
                </option>

                {employees.map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                  >
                    {employee.firstName}{" "}
                    {employee.lastName} (
                    {employee.employeeNumber})
                  </option>
                ))}
              </select>
            </label>

            {/* DATE AND TIME */}
            <label>
              Interview Date & Time *

              <input
                type="datetime-local"
                name="scheduledAt"
                value={form.scheduledAt}
                onChange={handleChange}
                required
              />
            </label>

            {/* DURATION */}
            <label>
              Duration (minutes) *

              <input
                type="number"
                name="durationMinutes"
                min="1"
                max="600"
                value={form.durationMinutes}
                onChange={handleChange}
                required
              />
            </label>

            {/* INTERVIEW TYPE */}
            <label>
              Interview Type *

              <select
                name="interviewType"
                value={form.interviewType}
                onChange={handleChange}
                required
              >
                <option value="Technical">Technical</option>
                <option value="HR">HR</option>
                <option value="Managerial">Managerial</option>
                <option value="Behavioral">Behavioral</option>
                <option value="Final">Final</option>
                <option value="Other">Other</option>
              </select>
            </label>

            {/* LOCATION */}
            <label>
              Interview Location

              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Office location or meeting room"
              />
            </label>

            {/* MEETING LINK */}
            <label className="interview-full-width">
              Meeting Link

              <input
                type="url"
                name="meetingLink"
                value={form.meetingLink}
                onChange={handleChange}
                placeholder="https://meet.example.com/..."
              />
            </label>

          </div>

          {/* SUBMIT */}
          <div className="interview-form-actions">
            <button
              type="submit"
              disabled={
                saving ||
                applications.length === 0
              }
            >
              {saving
                ? "Scheduling..."
                : "Schedule Interview"}
            </button>
          </div>

          {applications.length === 0 && (
            <p className="interview-hint">
              Create a job application before scheduling an interview.
            </p>
          )}

          {employees.length === 0 && !loading && (
            <p className="interview-hint">
              No active employees are available for interviewer assignment.
            </p>
          )}

        </form>
      </section>

      {/* INTERVIEW LIST */}
      <section className="interview-card">

        <div className="interview-list-heading">
          <div>
            <h2>All Interviews</h2>

            <p>
              {filteredInterviews.length} interview(s) found
            </p>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="interview-filters">

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search candidate or job..."
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

          </div>
        </div>

        {/* LOADING AND EMPTY STATES */}
        {loading ? (
          <div className="interview-empty">
            Loading interviews...
          </div>
        ) : filteredInterviews.length === 0 ? (
          <div className="interview-empty">
            No interviews found.
          </div>
        ) : (

          <div className="interview-list">

            {filteredInterviews.map((interview) => (
              <InterviewCard
                key={interview.id}
                interview={interview}
                updating={updatingId === interview.id}
                onStatusChange={handleStatusChange}
                onFeedbackSave={handleFeedbackSave}
              />
            ))}

          </div>
        )}

      </section>
    </div>
  );
}

// ======================================
// INTERVIEW CARD
// ======================================

type InterviewCardProps = {
  interview: Interview;
  updating: boolean;

  onStatusChange: (
    id: string,
    status: InterviewStatus
  ) => Promise<void>;

  onFeedbackSave: (
    id: string,
    feedback: string,
    rating: string
  ) => Promise<void>;
};

function InterviewCard({
  interview,
  updating,
  onStatusChange,
  onFeedbackSave,
}: InterviewCardProps) {

  const [feedback, setFeedback] = useState(
    interview.feedback || ""
  );

  const [rating, setRating] = useState(
    interview.rating == null
      ? ""
      : String(interview.rating)
  );

  useEffect(() => {
    setFeedback(interview.feedback || "");

    setRating(
      interview.rating == null
        ? ""
        : String(interview.rating)
    );
  }, [interview.feedback, interview.rating]);

  const candidate = interview.application?.candidate;
  const opening = interview.application?.jobOpening;

  const interviewerName = interview.interviewer
    ? `${interview.interviewer.firstName} ${interview.interviewer.lastName}`
    : "Not assigned";

  return (
    <article className="interview-item">

      {/* CARD HEADER */}
      <div className="interview-item-top">

        <div>
          <h3>
            {candidate?.firstName || "Candidate"}{" "}
            {candidate?.lastName || ""}
          </h3>

          <p>
            {opening?.title || "Job opening not available"}
          </p>

          <span className="interview-email">
            {candidate?.email || "—"}
          </span>
        </div>

        {/* STATUS */}
        <select
          className={`interview-status status-${interview.status.toLowerCase()}`}
          value={interview.status}
          disabled={updating}
          onChange={(event) =>
            void onStatusChange(
              interview.id,
              event.target.value as InterviewStatus
            )
          }
        >
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

      </div>

      {/* INTERVIEW DETAILS */}
      <div className="interview-details">

        <div>
          <span>Date & Time</span>

          <strong>
            {new Date(
              interview.scheduledAt
            ).toLocaleString()}
          </strong>
        </div>

        <div>
          <span>Duration</span>

          <strong>
            {interview.durationMinutes || 60} minutes
          </strong>
        </div>

        <div>
          <span>Interview Type</span>

          <strong>
            {interview.interviewType || "—"}
          </strong>
        </div>

        <div>
          <span>Interviewer</span>

          <strong>
            {interviewerName}
          </strong>

          {interview.interviewer?.employeeNumber && (
            <small>
              {interview.interviewer.employeeNumber}
            </small>
          )}
        </div>

      </div>

      {/* LOCATION AND MEETING LINK */}
      {(interview.location || interview.meetingLink) && (
        <div className="interview-location">

          {interview.location && (
            <span>
              Location: {interview.location}
            </span>
          )}

          {interview.meetingLink && (
            <a
              href={interview.meetingLink}
              target="_blank"
              rel="noreferrer"
            >
              Open meeting link
            </a>
          )}

        </div>
      )}

      {/* FEEDBACK */}
      <div className="interview-feedback">

        <label>
          Interview Feedback

          <textarea
            rows={3}
            value={feedback}
            onChange={(event) =>
              setFeedback(event.target.value)
            }
            placeholder="Enter interview feedback..."
          />
        </label>

        <label>
          Rating (1–5)

          <select
            value={rating}
            onChange={(event) =>
              setRating(event.target.value)
            }
          >
            <option value="">Not rated</option>
            <option value="1">1 - Poor</option>
            <option value="2">2 - Below expectations</option>
            <option value="3">3 - Average</option>
            <option value="4">4 - Good</option>
            <option value="5">5 - Excellent</option>
          </select>
        </label>

        <button
          type="button"
          disabled={updating}
          onClick={() =>
            void onFeedbackSave(
              interview.id,
              feedback,
              rating
            )
          }
        >
          {updating
            ? "Saving..."
            : "Save Feedback"}
        </button>

      </div>
    </article>
  );
}

export default InterviewManagement;
