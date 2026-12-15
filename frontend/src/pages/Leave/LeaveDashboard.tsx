import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  getMyLeaveBalances,
  getMyLeaveRequests,
  getLeaveTypes,
  applyForLeave,
  cancelLeaveRequest,
  type LeaveBalance,
  type LeaveRequest,
  type LeaveType,
  type CreateLeaveRequest
} from "../../services/leaveService.ts";

import "./LeaveDashboard.css";

const LeaveDashboard = () => {
  const navigate = useNavigate();
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);

  const [form, setForm] = useState<CreateLeaveRequest>({
    leaveTypeId: "",
    startDate: "",
    endDate: "",
    reason: ""
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [balanceResponse, requestResponse, typeResponse] =
        await Promise.all([
          getMyLeaveBalances(),
          getMyLeaveRequests(),
          getLeaveTypes()
        ]);

      const extractArray = (response: any): any[] => {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response?.data?.data)) return response.data.data;
        if (Array.isArray(response?.data?.balances)) return response.data.balances;
        if (Array.isArray(response?.data?.requests)) return response.data.requests;
        if (Array.isArray(response?.data?.leaveTypes)) return response.data.leaveTypes;
        if (Array.isArray(response?.balances)) return response.balances;
        if (Array.isArray(response?.requests)) return response.requests;
        if (Array.isArray(response?.leaveTypes)) return response.leaveTypes;
        return [];
      };

      setBalances(extractArray(balanceResponse));
      setRequests(extractArray(requestResponse));
      setLeaveTypes(extractArray(typeResponse));
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to load leave dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  const handleApply = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await applyForLeave(form);

      setSuccess("Leave application submitted successfully.");

      setForm({
        leaveTypeId: "",
        startDate: "",
        endDate: "",
        reason: ""
      });

      await loadDashboard();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to submit leave application."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this leave request?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await cancelLeaveRequest(id);

      setSuccess("Leave request cancelled successfully.");
      await loadDashboard();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to cancel leave request."
      );
    }
  };

  if (loading) {
    return <div className="leave-loading">Loading leave dashboard...</div>;
  }

  return (
    <div className="leave-dashboard">
      <button
        type="button"
        className="recruitment-back-button"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        <span>Back to Dashboard</span>
      </button>
      <div className="leave-header">
        <div>
          <span className="leave-eyebrow">EMPLOYEE SELF SERVICE</span>
          <h1>Leave Management</h1>
          <p>Manage your leave balances and applications.</p>
        </div>

        <button className="leave-refresh" onClick={loadDashboard}>
          Refresh
        </button>
      </div>

      {error && <div className="leave-alert error">{error}</div>}
      {success && <div className="leave-alert success">{success}</div>}

      <section className="leave-section">
        <div className="leave-section-heading">
          <div>
            <h2>My Leave Balance</h2>
            <p>Your current leave allocation and usage.</p>
          </div>
        </div>

        <div className="leave-balance-grid">
          {balances.length > 0 ? (
            balances.map((balance) => (
              <div className="leave-balance-card" key={balance.id}>
                <div className="balance-card-top">
                  <span className="balance-icon">L</span>
                  <span className="balance-year">{balance.year}</span>
                </div>

                <h3>
                  {balance.leaveType?.name || "Leave"}
                </h3>

                <div className="balance-remaining">
                  {Number(balance.remainingDays ?? (
                    Number(balance.allocatedDays) -
                    Number(balance.usedDays)
                  )).toFixed(1)}
                  <span> days available</span>
                </div>

                <div className="balance-progress">
                  <div
                    style={{
                      width: `${Number(balance.allocatedDays) > 0
                          ? Math.min(
                            100,
                            (Number(balance.usedDays) /
                              Number(balance.allocatedDays)) * 100
                          )
                          : 0
                        }%`
                    }}
                  />
                </div>

                <div className="balance-details">
                  <span>Allocated: {Number(balance.allocatedDays)}</span>
                  <span>Used: {Number(balance.usedDays)}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="leave-empty">
              No leave balances have been allocated yet.
            </div>
          )}
        </div>
      </section>

      <section className="leave-content-grid">
        <div className="leave-panel">
          <div className="leave-panel-heading">
            <h2>Apply for Leave</h2>
            <p>Submit a new leave application.</p>
          </div>

          <form onSubmit={handleApply} className="leave-form">
            <div className="leave-field">
              <label>Leave Type</label>
              <select
                name="leaveTypeId"
                value={form.leaveTypeId}
                onChange={handleChange}
                required
              >
                <option value="">Select leave type</option>
                {leaveTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="leave-date-grid">
              <div className="leave-field">
                <label>Start Date</label>
                <input
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="leave-field">
                <label>End Date</label>
                <input
                  type="date"
                  name="endDate"
                  value={form.endDate}
                  min={form.startDate || undefined}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="leave-field">
              <label>Reason</label>
              <textarea
                name="reason"
                value={form.reason}
                onChange={handleChange}
                placeholder="Explain why you need leave..."
                rows={4}
                required
              />
            </div>

            <button
              type="submit"
              className="leave-submit"
              disabled={submitting || leaveTypes.length === 0}
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </form>
        </div>

        <div className="leave-panel leave-info-panel">
          <h2>Application Guide</h2>

          <div className="leave-guide-item">
            <span>01</span>
            <div>
              <h3>Select leave type</h3>
              <p>Choose the leave category you want to apply for.</p>
            </div>
          </div>

          <div className="leave-guide-item">
            <span>02</span>
            <div>
              <h3>Choose your dates</h3>
              <p>Enter the beginning and ending dates of your leave.</p>
            </div>
          </div>

          <div className="leave-guide-item">
            <span>03</span>
            <div>
              <h3>Submit for approval</h3>
              <p>Your request will be sent for HR review.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="leave-section">
        <div className="leave-section-heading">
          <div>
            <h2>My Leave Requests</h2>
            <p>Track the status of your applications.</p>
          </div>
        </div>

        <div className="leave-table-wrapper">
          <table className="leave-table">
            <thead>
              <tr>
                <th>Leave Type</th>
                <th>From</th>
                <th>To</th>
                <th>Days</th>
                <th>Status</th>
                <th>Remarks</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {requests.length > 0 ? (
                requests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      {request.leaveType?.name || "Leave"}
                    </td>
                    <td>
                      {new Date(request.startDate).toLocaleDateString()}
                    </td>
                    <td>
                      {new Date(request.endDate).toLocaleDateString()}
                    </td>
                    <td>{Number(request.totalDays)}</td>
                    <td>
                      <span
                        className={`leave-status ${request.status.toLowerCase()}`}
                      >
                        {request.status}
                      </span>
                    </td>
                    <td>{request.reviewRemarks || "—"}</td>
                    <td>
                      {request.status === "PENDING" && (
                        <button
                          className="leave-cancel"
                          onClick={() => handleCancel(request.id)}
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="leave-table-empty">
                    You have not submitted any leave requests.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default LeaveDashboard;
