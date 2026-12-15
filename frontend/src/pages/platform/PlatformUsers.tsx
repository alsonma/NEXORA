
import {
  Users,
  Search,
  RefreshCw,
  Eye,
  CheckCircle2,
  Ban,
  X,
  Building2,
  CalendarDays,
  Mail,
  Phone,
  ShieldCheck,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import { useEffect, useState } from "react";
import api from "../../services/api";

interface PlatformUserMembership {
  id: string;
  roleCode: string;
  status: string;
  createdAt?: string;
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
    businessType?: string;
  };
}

interface PlatformUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: "active" | "pending" | "blocked";
  emailVerifiedAt?: string | null;
  platformRoleCode: string | null;
  createdAt: string;
  updatedAt: string;
  memberships: PlatformUserMembership[];
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

function PlatformUsers() {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const [selectedUser, setSelectedUser] =
    useState<PlatformUser | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [updatingUserId, setUpdatingUserId] =
    useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // Fetch platform users.
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const params: Record<string, string | number> = {
        page,
        limit: pagination.limit
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      if (statusFilter !== "ALL") {
        params.status = statusFilter.toLowerCase();
      }

      const response = await api.get("/platform/users", {
        params
      });

      setUsers(response.data.data || []);

      setPagination(
        response.data.pagination || {
          page,
          limit: 10,
          total: 0,
          totalPages: 0
        }
      );
    } catch (err) {
      console.error("Failed to load platform users:", err);
      setError("Unable to load platform users. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchUsers();
  }, [page, search, statusFilter]);

  // Fetch user details.
  const fetchUserDetails = async (userId: string) => {
    try {
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedUser(null);

      const response = await api.get(
        `/platform/users/${userId}`
      );

      setSelectedUser(response.data.data);
    } catch (err) {
      console.error("Failed to load user details:", err);
      setDetailsError("Unable to load user details. Please try again.");
    } finally {
      setDetailsLoading(false);
    }
  };

  // Activate or block a user.
  const handleStatusChange = async (
    user: PlatformUser,
    newStatus: "active" | "blocked"
  ) => {
    const action = newStatus === "blocked" ? "block" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingUserId(user.id);
      setMessage("");
      setActionError("");

      await api.patch(
        `/platform/users/${user.id}/status`,
        { status: newStatus }
      );

      setMessage(
        `${user.name} ${newStatus === "active" ? "activated" : "blocked"} successfully.`
      );

      setSelectedUser((current) =>
        current?.id === user.id
          ? { ...current, status: newStatus }
          : current
      );

      await fetchUsers();
    } catch (err) {
      console.error("Failed to update user status:", err);
      setActionError(
        `Unable to ${action} ${user.name}. Please try again.`
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const closeDetails = () => {
    setSelectedUser(null);
    setDetailsError("");
    setDetailsLoading(false);
  };

  return (
    <section className="platform-companies-card">

      {/* USER DETAILS MODAL */}
      {(selectedUser || detailsLoading || detailsError) && (
        <div style={overlayStyle} onClick={closeDetails}>
          <div
            style={modalStyle}
            onClick={(event) => event.stopPropagation()}
          >
            <div style={modalHeaderStyle}>
              <div>
                <span style={eyebrowStyle}>USER INFORMATION</span>
                <h2 style={{ margin: "7px 0 0", color: "#17243a" }}>
                  User Details
                </h2>
              </div>

              <button
                onClick={closeDetails}
                style={closeIconStyle}
                aria-label="Close user details"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading && (
              <div style={messageStyle}>
                <RefreshCw size={22} />
                <p>Loading user details...</p>
              </div>
            )}

            {detailsError && (
              <div style={errorStyle}>{detailsError}</div>
            )}

            {selectedUser && (
              <>
                <div style={userSummaryStyle}>
                  <div style={userAvatarStyle}>
                    {selectedUser.name.charAt(0).toUpperCase()}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ margin: "0 0 5px", color: "#17243a" }}>
                      {selectedUser.name}
                    </h3>
                    <span style={{ color: "#64748b", fontSize: "13px" }}>
                      {selectedUser.email}
                    </span>
                  </div>

                  <span
                    className={`platform-status-badge ${selectedUser.status}`}
                  >
                    <span />
                    {selectedUser.status}
                  </span>
                </div>

                <div style={detailsGridStyle}>
                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Mail size={14} /> Email
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedUser.email}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Phone size={14} /> Phone
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedUser.phone || "Not provided"}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <ShieldCheck size={14} /> Platform Role
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedUser.platformRoleCode || "Company user"}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <CalendarDays size={14} /> Registered
                    </span>
                    <strong style={detailValueStyle}>
                      {formatDate(selectedUser.createdAt)}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Mail size={14} /> Email Verification
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedUser.emailVerifiedAt
                        ? "Verified"
                        : "Not verified"}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Users size={14} /> Company Memberships
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedUser.memberships.length}
                    </strong>
                  </div>
                </div>

                <div style={{ marginTop: "24px" }}>
                  <h3 style={{ color: "#17243a", fontSize: "16px" }}>
                    Company Memberships
                  </h3>

                  {selectedUser.memberships.length === 0 ? (
                    <p style={{ color: "#718096", fontSize: "14px" }}>
                      This user has no company memberships.
                    </p>
                  ) : (
                    <div style={{ display: "grid", gap: "10px" }}>
                      {selectedUser.memberships.map((membership) => (
                        <div
                          key={membership.id}
                          style={membershipCardStyle}
                        >
                          <Building2 size={19} color="#3479eb" />

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <strong style={{ color: "#17243a" }}>
                              {membership.tenant.name}
                            </strong>
                            <div style={{ color: "#718096", fontSize: "12px" }}>
                              {membership.roleCode} · {membership.tenant.slug}
                            </div>
                          </div>

                          <span
                            className={`platform-status-badge ${membership.status.toLowerCase()}`}
                          >
                            <span />
                            {membership.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {selectedUser.platformRoleCode === null && (
                  <div style={modalActionsStyle}>
                    {selectedUser.status === "blocked" ? (
                      <button
                        onClick={() =>
                          void handleStatusChange(selectedUser, "active")
                        }
                        disabled={updatingUserId === selectedUser.id}
                        style={activateButtonStyle}
                      >
                        <CheckCircle2 size={15} />
                        {updatingUserId === selectedUser.id
                          ? "Updating..."
                          : "Activate User"}
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          void handleStatusChange(selectedUser, "blocked")
                        }
                        disabled={updatingUserId === selectedUser.id}
                        style={suspendButtonStyle}
                      >
                        <Ban size={15} />
                        {updatingUserId === selectedUser.id
                          ? "Updating..."
                          : "Block User"}
                      </button>
                    )}

                    <button onClick={closeDetails} style={closeButtonStyle}>
                      Close
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="platform-companies-heading">
        <div>
          <h3>Platform Users</h3>
          <p>View and manage users across all registered companies.</p>
        </div>

        <button
          className="platform-refresh-button"
          onClick={() => void fetchUsers()}
          disabled={loading}
          title="Refresh users"
        >
          <RefreshCw
            size={16}
            className={loading ? "platform-spinning" : ""}
          />
          Refresh
        </button>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="platform-table-toolbar">
        <div className="platform-search">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </div>

        <select
          className="platform-status-filter"
          value={statusFilter}
          onChange={(event) => {
            setPage(1);
            setStatusFilter(event.target.value);
          }}
          aria-label="Filter users by status"
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING">Pending</option>
          <option value="BLOCKED">Blocked</option>
        </select>
      </div>

      {message && <div style={successStyle}>{message}</div>}
      {actionError && <div style={errorStyle}>{actionError}</div>}

      {error && (
        <div className="platform-error">
          <span>{error}</span>
          <button onClick={() => void fetchUsers()}>Try again</button>
        </div>
      )}

      {/* USERS TABLE */}
      <div className="platform-table-wrapper">
        <table className="platform-companies-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Phone</th>
              <th>Companies</th>
              <th>Status</th>
              <th>Registered</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="platform-table-message">
                  Loading users...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={6} className="platform-table-message">
                  User data could not be loaded.
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="platform-table-message">
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="platform-company-cell">
                      <div className="platform-company-avatar">
                        {user.name.charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>
                  </td>

                  <td>{user.phone || "—"}</td>

                  <td>
                    <span className="platform-membership-count">
                      <Building2 size={14} />
                      {user.memberships.length}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`platform-status-badge ${user.status}`}
                    >
                      <span />
                      {user.status}
                    </span>
                  </td>

                  <td>
                    <span className="platform-registered-date">
                      <CalendarDays size={14} />
                      {formatDate(user.createdAt)}
                    </span>
                  </td>

                  <td>
                    <div style={tableActionsStyle}>
                      <button
                        onClick={() => void fetchUserDetails(user.id)}
                        style={viewButtonStyle}
                        title="View user details"
                      >
                        <Eye size={15} />
                        View
                      </button>

                      {user.platformRoleCode === null && (
                        user.status === "blocked" ? (
                          <button
                            onClick={() =>
                              void handleStatusChange(user, "active")
                            }
                            disabled={updatingUserId === user.id}
                            style={activateButtonStyle}
                          >
                            <CheckCircle2 size={15} />
                            Activate
                          </button>
                        ) : (
                          <button
                            onClick={() =>
                              void handleStatusChange(user, "blocked")
                            }
                            disabled={updatingUserId === user.id}
                            style={suspendButtonStyle}
                          >
                            <Ban size={15} />
                            Block
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      <div style={paginationStyle}>
        <span style={{ color: "#64748b", fontSize: "13px" }}>
          Showing {users.length} of {pagination.total} users
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1 || loading}
            style={paginationButtonStyle}
            aria-label="Previous page"
          >
            <ChevronLeft size={17} />
          </button>

          <span style={{ fontSize: "13px", color: "#475569" }}>
            Page {pagination.totalPages === 0 ? 0 : page} of {pagination.totalPages}
          </span>

          <button
            onClick={() =>
              setPage((current) =>
                Math.min(pagination.totalPages, current + 1)
              )
            }
            disabled={
              loading ||
              pagination.totalPages === 0 ||
              page >= pagination.totalPages
            }
            style={paginationButtonStyle}
            aria-label="Next page"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}

// Component styles.
const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(10, 20, 38, 0.65)",
  zIndex: 2000,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px"
};

const modalStyle: React.CSSProperties = {
  background: "#ffffff",
  width: "100%",
  maxWidth: "700px",
  maxHeight: "90vh",
  overflowY: "auto",
  borderRadius: "16px",
  padding: "28px",
  boxShadow: "0 20px 60px rgba(0,0,0,0.2)"
};

const modalHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "25px"
};

const eyebrowStyle: React.CSSProperties = {
  color: "#3479eb",
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "1px"
};

const closeIconStyle: React.CSSProperties = {
  border: "none",
  background: "#f1f4f9",
  borderRadius: "9px",
  width: "38px",
  height: "38px",
  cursor: "pointer"
};

const userSummaryStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  padding: "20px",
  background: "#f5f7fb",
  borderRadius: "12px",
  marginBottom: "22px"
};

const userAvatarStyle: React.CSSProperties = {
  width: "52px",
  height: "52px",
  borderRadius: "13px",
  background: "#3479eb",
  color: "#ffffff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "22px",
  fontWeight: 700
};

const detailsGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "14px"
};

const detailCardStyle: React.CSSProperties = {
  padding: "15px",
  background: "#f8faff",
  border: "1px solid #e8edf5",
  borderRadius: "10px",
  display: "flex",
  flexDirection: "column",
  gap: "9px",
  minWidth: 0
};

const detailLabelStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "7px",
  color: "#718096",
  fontSize: "12px",
  fontWeight: 600
};

const detailValueStyle: React.CSSProperties = {
  color: "#17243a",
  fontSize: "13px",
  overflowWrap: "anywhere"
};

const membershipCardStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "14px",
  background: "#f8faff",
  border: "1px solid #e8edf5",
  borderRadius: "10px"
};

const modalActionsStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "12px",
  marginTop: "25px"
};

const tableActionsStyle: React.CSSProperties = {
  display: "flex",
  gap: "8px",
  flexWrap: "wrap"
};

const viewButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "8px 11px",
  border: "1px solid #dce5f2",
  borderRadius: "7px",
  background: "#f5f8ff",
  color: "#2866d5",
  fontSize: "12px",
  fontWeight: 600,
  cursor: "pointer"
};

const suspendButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "8px 11px",
  border: "1px solid #f2c6c6",
  borderRadius: "7px",
  background: "#fff5f5",
  color: "#c0392b",
  fontSize: "12px",
  fontWeight: 600,
  cursor: "pointer"
};

const activateButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "8px 11px",
  border: "1px solid #b9e5cb",
  borderRadius: "7px",
  background: "#f0fff5",
  color: "#218653",
  fontSize: "12px",
  fontWeight: 600,
  cursor: "pointer"
};

const closeButtonStyle: React.CSSProperties = {
  background: "#3479eb",
  color: "#ffffff",
  border: "none",
  borderRadius: "8px",
  padding: "10px 22px",
  fontWeight: 600,
  cursor: "pointer"
};

const successStyle: React.CSSProperties = {
  padding: "12px 16px",
  marginBottom: "15px",
  background: "#effff5",
  color: "#218653",
  borderRadius: "8px",
  fontSize: "14px"
};

const errorStyle: React.CSSProperties = {
  padding: "12px 16px",
  marginBottom: "15px",
  background: "#fff1f1",
  color: "#c0392b",
  borderRadius: "8px",
  fontSize: "14px"
};

const messageStyle: React.CSSProperties = {
  padding: "40px 10px",
  textAlign: "center",
  color: "#64748b"
};

const paginationStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "15px",
  padding: "18px 0 4px"
};

const paginationButtonStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "34px",
  height: "34px",
  border: "1px solid #dce5f2",
  borderRadius: "7px",
  background: "#ffffff",
  color: "#334155",
  cursor: "pointer"
};

export default PlatformUsers;
