import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  getAllLeaveRequests,
  reviewLeaveRequest,
  type LeaveRequest
} from "../../services/leaveService.ts";

import "./HRLeaveManagement.css";

type FilterStatus = "ALL" | "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

const HRLeaveManagement = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("ALL");
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllLeaveRequests();

      const data = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.requests)
            ? response.data.requests
            : Array.isArray(response?.requests)
              ? response.requests
              : [];

      setRequests(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to load leave requests."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const filteredRequests = useMemo(() => {
    if (filter === "ALL") return requests;

    return requests.filter(
      request => request.status === filter
    );
  }, [requests, filter]);

  const handleReview = async (
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) => {
    try {
      setProcessingId(requestId);
      setError("");
      setSuccess("");

      await reviewLeaveRequest(
        requestId,
        decision,
        remarks[requestId]?.trim() || undefined
      );

      setSuccess(
        `Leave request ${decision.toLowerCase()} successfully.`
      );

      await loadRequests();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        `Unable to ${decision.toLowerCase()} leave request.`
      );
    } finally {
      setProcessingId(null);
    }
  };

  const pendingCount = requests.filter(
    request => request.status === "PENDING"
  ).length;

  const approvedCount = requests.filter(
    request => request.status === "APPROVED"
  ).length;

  const rejectedCount = requests.filter(
    request => request.status === "REJECTED"
  ).length;

  if (loading) {
    return (
      <div className="hr-leave-loading">
        Loading leave management...
      </div>
    );
  }

  return (
    <div className="hr-leave-page">
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Dashboard</span>
      </button>
      <header className="hr-leave-header">
        <div>
          <span className="hr-leave-eyebrow">
            HUMAN RESOURCE MANAGEMENT
          </span>
          <h1>Leave Management</h1>
          <p>Review and manage employee leave applications.</p>
        </div>

        <button
          className="hr-leave-refresh"
          onClick={loadRequests}
          disabled={loading}
        >
          Refresh
        </button>
      </header>

      {error && (
        <div className="hr-leave-alert error">{error}</div>
      )}

      {success && (
        <div className="hr-leave-alert success">{success}</div>
      )}

      <section className="hr-leave-stats">
        <div className="hr-leave-stat">
          <span>Total Requests</span>
          <strong>{requests.length}</strong>
        </div>

        <div className="hr-leave-stat pending-stat">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="hr-leave-stat approved-stat">
          <span>Approved</span>
          <strong>{approvedCount}</strong>
        </div>

        <div className="hr-leave-stat rejected-stat">
          <span>Rejected</span>
          <strong>{rejectedCount}</strong>
        </div>
      </section>

      <section className="hr-leave-list">
        <div className="hr-leave-list-header">
          <div>
            <h2>Employee Leave Requests</h2>
            <p>Review each request and record your decision.</p>
          </div>

          <select
            value={filter}
            onChange={event =>
              setFilter(event.target.value as FilterStatus)
            }
          >
            <option value="ALL">All Requests</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="hr-leave-empty">
            No leave requests found.
          </div>
        ) : (
          <div className="hr-leave-table-wrapper">
            <table className="hr-leave-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Leave Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Review</th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map(request => {
                  const employeeName = request.employee
                    ? `${request.employee.firstName} ${request.employee.lastName}`
                    : "Employee";

                  return (
                    <tr key={request.id}>
                      <td>
                        <strong>{employeeName}</strong>
                        <small>
                          {request.employee?.employeeNumber || "—"}
                        </small>
                      </td>

                      <td>
                        {request.leaveType?.name || "Leave"}
                      </td>

                      <td>
                        <div className="hr-leave-dates">
                          <span>
                            {new Date(request.startDate).toLocaleDateString()}
                          </span>
                          <span>to</span>
                          <span>
                            {new Date(request.endDate).toLocaleDateString()}
                          </span>
                        </div>
                      </td>

                      <td>{Number(request.totalDays)}</td>

                      <td className="hr-leave-reason">
                        {request.reason}
                      </td>

                      <td>
                        <span
                          className={`hr-leave-status ${request.status.toLowerCase()}`}
                        >
                          {request.status}
                        </span>
                      </td>

                      <td>
                        {request.status === "PENDING" ? (
                          <div className="hr-leave-review">
                            <textarea
                              placeholder="Review remarks (optional)"
                              rows={2}
                              value={remarks[request.id] || ""}
                              onChange={event =>
                                setRemarks(previous => ({
                                  ...previous,
                                  [request.id]: event.target.value
                                }))
                              }
                            />

                            <div className="hr-leave-actions">
                              <button
                                className="hr-approve-btn"
                                disabled={processingId === request.id}
                                onClick={() =>
                                  handleReview(request.id, "APPROVED")
                                }
                              >
                                {processingId === request.id
                                  ? "Processing..."
                                  : "Approve"}
                              </button>

                              <button
                                className="hr-reject-btn"
                                disabled={processingId === request.id}
                                onClick={() =>
                                  handleReview(request.id, "REJECTED")
                                }
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className="hr-review-remarks">
                            {request.reviewRemarks || "—"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default HRLeaveManagement;
