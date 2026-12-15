
import {
  LayoutDashboard,
  Building2,
  Users,
  ShieldCheck,
  Bell,
  Search,
  Menu,
  LogOut,
  X,
  CalendarDays,
  TrendingUp,
  CheckCircle2,
  Ban,
  RefreshCw,
  Clock3,
  Eye,
  Hash,
  Phone,
  Mail,
  Briefcase
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import "./PlatformDashboard.css";
import logo from "../../assets/logoname.webp";
import api from "../../services/api";
import PlatformUsers from "./PlatformUsers";
import PlatformAccessControl from "./PlatformAccessControl";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  businessType: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    memberships: number;
  };
}

interface TenantEmployee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  employmentStatus: string;
  status: string;
  dateOfJoining: string;
  createdAt: string;
  department: {
    id: string;
    name: string;
  } | null;
  designation: {
    id: string;
    name: string;
  } | null;
  branch: {
    id: string;
    name: string;
  } | null;
}

interface TenantDetails extends Tenant {
  employeeCount: number;
  employees: TenantEmployee[];
}

type DashboardSection =
  | "overview"
  | "companies"
  | "users"
  | "access";

function PlatformDashboard() {
  const navigate = useNavigate();

  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeSection, setActiveSection] =
    useState<DashboardSection>("overview");

  const [selectedTenant, setSelectedTenant] =
    useState<TenantDetails | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [updatingTenantId, setUpdatingTenantId] =
    useState<string | null>(null);

  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");

  // Fetch all companies.
  const fetchTenants = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/platform/tenants");

      setTenants(response.data.data || []);
    } catch (err) {
      console.error("Failed to load companies:", err);
      setError("Unable to load companies. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch individual company details and employees.
  const fetchTenantDetails = async (tenantId: string) => {
    try {
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedTenant(null);

      const response = await api.get(
        `/platform/tenants/${tenantId}`
      );

      setSelectedTenant(response.data.data);
    } catch (err) {
      console.error("Failed to load company details:", err);

      setDetailsError(
        "Unable to load company details. Please try again."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // Suspend or activate a company.
  const handleTenantStatusChange = async (
    tenant: Tenant,
    newStatus: "active" | "suspended"
  ) => {
    const action =
      newStatus === "suspended" ? "suspend" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${tenant.name}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingTenantId(tenant.id);
      setStatusMessage("");
      setStatusError("");

      const response = await api.patch(
        `/platform/tenants/${tenant.id}/status`,
        { status: newStatus }
      );

      const updatedTenant = response.data.data;

      setSelectedTenant((current) =>
        current?.id === tenant.id
          ? {
              ...current,
              status: updatedTenant.status,
              updatedAt: updatedTenant.updatedAt
            }
          : current
      );

      setStatusMessage(
        `${tenant.name} ${
          newStatus === "active" ? "activated" : "suspended"
        } successfully.`
      );

      await fetchTenants();
    } catch (err) {
      console.error("Failed to update company status:", err);

      setStatusError(
        `Unable to ${action} ${tenant.name}. Please try again.`
      );
    } finally {
      setUpdatingTenantId(null);
    }
  };

  // Close company details.
  const closeTenantDetails = () => {
    setSelectedTenant(null);
    setDetailsError("");
    setDetailsLoading(false);
  };

  useEffect(() => {
    void fetchTenants();
  }, []);

  // Dashboard statistics.
  const totalCompanies = tenants.length;

  const activeCompanies = tenants.filter(
    (tenant) => tenant.status.toLowerCase() === "active"
  ).length;

  const suspendedCompanies = tenants.filter(
    (tenant) => tenant.status.toLowerCase() === "suspended"
  ).length;

  const totalMemberships = tenants.reduce(
    (total, tenant) => total + tenant._count.memberships,
    0
  );

  // Search and status filtering.
  const filteredTenants = useMemo(() => {
    return tenants.filter((tenant) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        tenant.name.toLowerCase().includes(searchValue) ||
        tenant.slug.toLowerCase().includes(searchValue) ||
        tenant.businessType.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" ||
        tenant.status.toUpperCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  // Logout.
  const handleLogout = () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("userRole");
    sessionStorage.removeItem("sessionType");

    navigate("/");
  };

  // Sidebar navigation and active state.
  const scrollToSection = (
    sectionId: string,
    section: DashboardSection
  ) => {
    setActiveSection(section);
    setSidebarOpen(false);

    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  // Format dates.
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="platform-layout">

      {/* COMPANY DETAILS MODAL */}
      {(selectedTenant || detailsLoading || detailsError) && (
        <div
          onClick={closeTenantDetails}
          style={overlayStyle}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={modalStyle}
          >
            <div style={modalHeaderStyle}>
              <div>
                <span style={modalEyebrowStyle}>
                  COMPANY INFORMATION
                </span>

                <h2 style={{ margin: "7px 0 0", color: "#17243a" }}>
                  Company Details
                </h2>
              </div>

              <button
                onClick={closeTenantDetails}
                aria-label="Close company details"
                style={closeIconStyle}
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading && (
              <div style={loadingStyle}>
                <RefreshCw size={25} />
                <p>Loading company details and employees...</p>
              </div>
            )}

            {detailsError && (
              <div style={errorMessageStyle}>
                {detailsError}
              </div>
            )}

            {selectedTenant && (
              <>
                {/* COMPANY SUMMARY */}
                <div style={companySummaryStyle}>
                  <div style={companyInitialStyle}>
                    {selectedTenant.name.charAt(0).toUpperCase()}
                  </div>

                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: "0 0 5px", color: "#17243a" }}>
                      {selectedTenant.name}
                    </h3>

                    <span style={{ color: "#64748b", fontSize: "13px" }}>
                      {selectedTenant.slug}
                    </span>
                  </div>

                  <span
                    className={`platform-status-badge ${selectedTenant.status.toLowerCase()}`}
                  >
                    <span />
                    {selectedTenant.status}
                  </span>
                </div>

                {/* COMPANY INFORMATION */}
                <div style={detailsGridStyle}>
                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Hash size={14} /> Company ID
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedTenant.id}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Building2 size={14} /> Business Type
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedTenant.businessType.replace(/_/g, " ")}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Users size={14} /> Total Memberships
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedTenant._count.memberships}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Users size={14} /> Total Employees
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedTenant.employeeCount}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <CalendarDays size={14} /> Registered Date
                    </span>
                    <strong style={detailValueStyle}>
                      {formatDateTime(selectedTenant.createdAt)}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <Clock3 size={14} /> Last Updated
                    </span>
                    <strong style={detailValueStyle}>
                      {formatDateTime(selectedTenant.updatedAt)}
                    </strong>
                  </div>

                  <div style={detailCardStyle}>
                    <span style={detailLabelStyle}>
                      <ShieldCheck size={14} /> Workspace Status
                    </span>
                    <strong style={detailValueStyle}>
                      {selectedTenant.status.toUpperCase()}
                    </strong>
                  </div>
                </div>

                {/* EMPLOYEE LIST */}
                <div style={employeeSectionStyle}>
                  <div style={employeeHeadingStyle}>
                    <div>
                      <h3 style={{ margin: 0, color: "#17243a" }}>
                        Company Employees
                      </h3>
                      <p style={employeeSubtitleStyle}>
                        Employees registered in this company workspace.
                      </p>
                    </div>

                    <span style={employeeCountBadgeStyle}>
                      {selectedTenant.employeeCount} Employees
                    </span>
                  </div>

                  {selectedTenant.employees.length === 0 ? (
                    <div style={emptyEmployeesStyle}>
                      <Users size={30} />
                      <strong>No employees found</strong>
                      <span>
                        This company does not have any employee records yet.
                      </span>
                    </div>
                  ) : (
                    <div style={employeeTableWrapperStyle}>
                      <table style={employeeTableStyle}>
                        <thead>
                          <tr>
                            <th style={employeeThStyle}>Employee</th>
                            <th style={employeeThStyle}>Contact</th>
                            <th style={employeeThStyle}>Department</th>
                            <th style={employeeThStyle}>Designation</th>
                            <th style={employeeThStyle}>Branch</th>
                            <th style={employeeThStyle}>Employment</th>
                            <th style={employeeThStyle}>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {selectedTenant.employees.map((employee) => (
                            <tr key={employee.id}>
                              <td style={employeeTdStyle}>
                                <div style={employeeNameStyle}>
                                  <strong>
                                    {employee.firstName} {employee.lastName}
                                  </strong>
                                  <span>{employee.employeeNumber}</span>
                                </div>
                              </td>

                              <td style={employeeTdStyle}>
                                <div style={employeeContactStyle}>
                                  <span>
                                    <Mail size={13} />
                                    {employee.email}
                                  </span>
                                  <span>
                                    <Phone size={13} />
                                    {employee.phone || "Not provided"}
                                  </span>
                                </div>
                              </td>

                              <td style={employeeTdStyle}>
                                {employee.department?.name || "—"}
                              </td>

                              <td style={employeeTdStyle}>
                                {employee.designation?.name || "—"}
                              </td>

                              <td style={employeeTdStyle}>
                                {employee.branch?.name || "—"}
                              </td>

                              <td style={employeeTdStyle}>
                                <span style={employmentBadgeStyle}>
                                  <Briefcase size={12} />
                                  {employee.employmentStatus}
                                </span>
                              </td>

                              <td style={employeeTdStyle}>
                                <span
                                  style={{
                                    ...employeeStatusStyle,
                                    background:
                                      employee.status === "active"
                                        ? "#eafaf1"
                                        : "#fff1f1",
                                    color:
                                      employee.status === "active"
                                        ? "#218653"
                                        : "#c0392b"
                                  }}
                                >
                                  {employee.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* MODAL STATUS ACTIONS */}
                <div style={modalActionsStyle}>
                  <div>
                    {selectedTenant.status.toLowerCase() === "active" ? (
                      <button
                        onClick={() =>
                          void handleTenantStatusChange(
                            selectedTenant,
                            "suspended"
                          )
                        }
                        disabled={updatingTenantId === selectedTenant.id}
                        style={suspendButtonStyle}
                      >
                        <Ban size={15} />
                        {updatingTenantId === selectedTenant.id
                          ? "Updating..."
                          : "Suspend Company"}
                      </button>
                    ) : selectedTenant.status.toLowerCase() === "suspended" ? (
                      <button
                        onClick={() =>
                          void handleTenantStatusChange(
                            selectedTenant,
                            "active"
                          )
                        }
                        disabled={updatingTenantId === selectedTenant.id}
                        style={activateButtonStyle}
                      >
                        <CheckCircle2 size={15} />
                        {updatingTenantId === selectedTenant.id
                          ? "Updating..."
                          : "Activate Company"}
                      </button>
                    ) : null}
                  </div>

                  <button
                    onClick={closeTenantDetails}
                    style={closeButtonStyle}
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div
          className="platform-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`platform-sidebar ${sidebarOpen ? "open" : ""}`}>

        <div className="platform-brand">
          <img src={logo} alt="NEXORA" />

          <button
            className="platform-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="platform-workspace-label">
          PLATFORM MANAGEMENT
        </div>

        <nav className="platform-sidebar-menu">

          <button
            className={`platform-nav-link ${activeSection === "overview" ? "active" : ""}`}
            onClick={() =>
              scrollToSection("platform-overview", "overview")
            }
          >
            <LayoutDashboard size={19} />
            <span>Overview</span>
          </button>

          <button
            className={`platform-nav-link ${activeSection === "companies" ? "active" : ""}`}
            onClick={() =>
              scrollToSection("platform-companies", "companies")
            }
          >
            <Building2 size={19} />
            <span>Companies</span>
          </button>

          <button
            className={`platform-nav-link ${activeSection === "users" ? "active" : ""}`}
            onClick={() =>
              scrollToSection("platform-users", "users")
            }
          >
            <Users size={19} />
            <span>Platform Users</span>
          </button>

          <button
            className={`platform-nav-link ${activeSection === "access" ? "active" : ""}`}
            onClick={() =>
              scrollToSection("platform-access-control", "access")
            }
          >
            <ShieldCheck size={19} />
            <span>Access Control</span>
          </button>

        </nav>

        <div className="platform-sidebar-bottom">

          {/* <button
            className="platform-nav-link"
            disabled
            title="Platform Settings will be implemented later"
          >
            <Settings size={19} />
            <span>Platform Settings</span>
          </button> */}

          <button
            className="platform-nav-link platform-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Sign out</span>
          </button>

          <div className="platform-version">
            <span />
            NEXORA · Platform v1.0
          </div>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="platform-main">

        {/* HEADER */}
        <header className="platform-header">

          <div className="platform-header-left">

            <button
              className="platform-mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={23} />
            </button>

            <div>
              <div className="platform-breadcrumb">
                Platform / {
                  activeSection === "overview"
                    ? "Overview"
                    : activeSection === "companies"
                      ? "Companies"
                      : activeSection === "users"
                        ? "Platform Users"
                        : "Access Control"
                }
              </div>
              <h2>Platform Dashboard</h2>
            </div>

          </div>

          <div className="platform-header-right">

            <div className="platform-admin-badge">
              <ShieldCheck size={16} />
              Super Admin
            </div>

            <button
              className="platform-notification"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={20} />
            </button>

            <div className="platform-avatar">S</div>

            <div className="platform-profile-info">
              <strong>Super Administrator</strong>
              <span>Platform Owner</span>
            </div>

          </div>
        </header>

        <div className="platform-content">

          {/* WELCOME */}
          <section
            className="platform-welcome"
            id="platform-overview"
          >
            <div>
              <span className="platform-eyebrow">
                PLATFORM OVERVIEW
              </span>

              <h1>Welcome to NEXORA 👋</h1>

              <p>
                Monitor and manage all companies registered on your platform.
              </p>
            </div>

            <div className="platform-date">
              <CalendarDays size={17} />
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
              })}
            </div>
          </section>

          {/* STATISTICS */}
          <section className="platform-stats-grid">

            <div className="platform-stat-card">
              <div className="platform-stat-top">
                <span>Total Companies</span>
                <div className="platform-stat-icon blue">
                  <Building2 size={21} />
                </div>
              </div>

              <h2>{loading ? "—" : totalCompanies}</h2>

              <div className="platform-stat-description">
                <TrendingUp size={15} />
                Registered workspaces
              </div>
            </div>

            <div className="platform-stat-card">
              <div className="platform-stat-top">
                <span>Active Companies</span>
                <div className="platform-stat-icon green">
                  <CheckCircle2 size={21} />
                </div>
              </div>

              <h2>{loading ? "—" : activeCompanies}</h2>

              <div className="platform-stat-description">
                Currently active
              </div>
            </div>

            <div className="platform-stat-card">
              <div className="platform-stat-top">
                <span>Suspended Companies</span>
                <div className="platform-stat-icon orange">
                  <Ban size={21} />
                </div>
              </div>

              <h2>{loading ? "—" : suspendedCompanies}</h2>

              <div className="platform-stat-description">
                Suspended workspaces
              </div>
            </div>

            <div className="platform-stat-card">
              <div className="platform-stat-top">
                <span>Total Memberships</span>
                <div className="platform-stat-icon purple">
                  <Users size={21} />
                </div>
              </div>

              <h2>{loading ? "—" : totalMemberships}</h2>

              <div className="platform-stat-description">
                Across all companies
              </div>
            </div>

          </section>

          {/* COMPANIES */}
          <section
            className="platform-companies-card"
            id="platform-companies"
          >

            <div className="platform-companies-heading">
              <div>
                <h3>Registered Companies</h3>
                <p>View and monitor all company workspaces.</p>
              </div>

              <button
                className="platform-refresh-button"
                onClick={() => void fetchTenants()}
                disabled={loading}
                title="Refresh companies"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "platform-spinning" : ""}
                />
                Refresh
              </button>
            </div>

            <div className="platform-table-toolbar">

              <div className="platform-search">
                <Search size={17} />

                <input
                  type="text"
                  placeholder="Search companies..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                className="platform-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter companies by status"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="INACTIVE">Inactive</option>
              </select>

            </div>

            {statusMessage && (
              <div style={successMessageStyle}>
                {statusMessage}
              </div>
            )}

            {statusError && (
              <div style={errorMessageStyle}>
                {statusError}
              </div>
            )}

            {error && (
              <div className="platform-error">
                <span>{error}</span>
                <button onClick={() => void fetchTenants()}>
                  Try again
                </button>
              </div>
            )}

            {/* COMPANY TABLE */}
            <div className="platform-table-wrapper">

              <table className="platform-companies-table">

                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Business Type</th>
                    <th>Memberships</th>
                    <th>Status</th>
                    <th>Registered Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (
                    <tr>
                      <td colSpan={6} className="platform-table-message">
                        Loading companies...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={6} className="platform-table-message">
                        Company data could not be loaded.
                      </td>
                    </tr>
                  ) : filteredTenants.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="platform-table-message">
                        {tenants.length === 0
                          ? "No companies registered yet."
                          : "No companies match your search."}
                      </td>
                    </tr>
                  ) : (
                    filteredTenants.map((tenant) => (
                      <tr key={tenant.id}>

                        <td>
                          <div className="platform-company-cell">
                            <div className="platform-company-avatar">
                              {tenant.name.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <strong>{tenant.name}</strong>
                              <span>{tenant.slug}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="platform-business-type">
                            {tenant.businessType.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td>
                          <span className="platform-membership-count">
                            <Users size={14} />
                            {tenant._count.memberships}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`platform-status-badge ${tenant.status.toLowerCase()}`}
                          >
                            <span />
                            {tenant.status}
                          </span>
                        </td>

                        <td>
                          <span className="platform-registered-date">
                            <Clock3 size={14} />
                            {formatDate(tenant.createdAt)}
                          </span>
                        </td>

                        <td>
                          <div style={tableActionsStyle}>

                            <button
                              onClick={() =>
                                void fetchTenantDetails(tenant.id)
                              }
                              title="View company details and employees"
                              style={viewButtonStyle}
                            >
                              <Eye size={15} />
                              View Details
                            </button>

                            {tenant.status.toLowerCase() === "active" ? (
                              <button
                                onClick={() =>
                                  void handleTenantStatusChange(
                                    tenant,
                                    "suspended"
                                  )
                                }
                                disabled={updatingTenantId === tenant.id}
                                style={suspendButtonStyle}
                              >
                                <Ban size={15} />
                                {updatingTenantId === tenant.id
                                  ? "Updating..."
                                  : "Suspend"}
                              </button>
                            ) : tenant.status.toLowerCase() === "suspended" ? (
                              <button
                                onClick={() =>
                                  void handleTenantStatusChange(
                                    tenant,
                                    "active"
                                  )
                                }
                                disabled={updatingTenantId === tenant.id}
                                style={activateButtonStyle}
                              >
                                <CheckCircle2 size={15} />
                                {updatingTenantId === tenant.id
                                  ? "Updating..."
                                  : "Activate"}
                              </button>
                            ) : null}

                          </div>
                        </td>

                      </tr>
                    ))
                  )}

                </tbody>
              </table>
            </div>

            <div className="platform-table-footer">
              Showing {loading ? 0 : filteredTenants.length} of {tenants.length} companies
            </div>

          </section>

          {/* PLATFORM USERS */}
          <section id="platform-users">
            <PlatformUsers />
          </section>

          {/* ACCESS CONTROL */}
          <section id="platform-access-control">
            <PlatformAccessControl />
          </section>

          <footer className="platform-footer">
            <span>© 2026 NEXORA. All rights reserved.</span>
            <span>Platform Administration</span>
          </footer>

        </div>
      </main>
    </div>
  );
}

// Shared styles.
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
  maxWidth: "1200px",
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

const modalEyebrowStyle: React.CSSProperties = {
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
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
};

const loadingStyle: React.CSSProperties = {
  padding: "45px 10px",
  textAlign: "center",
  color: "#64748b"
};

const companySummaryStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  padding: "20px",
  background: "#f5f7fb",
  borderRadius: "12px",
  marginBottom: "22px"
};

const companyInitialStyle: React.CSSProperties = {
  width: "55px",
  height: "55px",
  borderRadius: "13px",
  background: "#3479eb",
  color: "#ffffff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "23px",
  fontWeight: 700
};

const detailsGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "16px"
};

const detailCardStyle: React.CSSProperties = {
  padding: "16px",
  background: "#f8faff",
  border: "1px solid #e8edf5",
  borderRadius: "10px",
  display: "flex",
  flexDirection: "column",
  gap: "10px",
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
  fontSize: "14px",
  overflowWrap: "anywhere"
};

const employeeSectionStyle: React.CSSProperties = {
  marginTop: "30px"
};

const employeeHeadingStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "12px",
  marginBottom: "16px"
};

const employeeSubtitleStyle: React.CSSProperties = {
  margin: "6px 0 0",
  color: "#718096",
  fontSize: "13px"
};

const employeeCountBadgeStyle: React.CSSProperties = {
  background: "#edf4ff",
  color: "#2866d5",
  padding: "8px 13px",
  borderRadius: "20px",
  fontSize: "12px",
  fontWeight: 700
};

const employeeTableWrapperStyle: React.CSSProperties = {
  width: "100%",
  overflowX: "auto",
  border: "1px solid #e8edf5",
  borderRadius: "10px"
};

const employeeTableStyle: React.CSSProperties = {
  width: "100%",
  minWidth: "1050px",
  borderCollapse: "collapse",
  fontSize: "13px"
};

const employeeThStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "13px 12px",
  background: "#f5f7fb",
  color: "#64748b",
  fontSize: "11px",
  fontWeight: 700,
  whiteSpace: "nowrap",
  borderBottom: "1px solid #e8edf5"
};

const employeeTdStyle: React.CSSProperties = {
  padding: "13px 12px",
  color: "#475569",
  borderBottom: "1px solid #edf0f5",
  verticalAlign: "middle"
};

const employeeNameStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "5px",
  minWidth: "130px"
};

const employeeContactStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: "175px"
};

// const employeeContactItemStyle: React.CSSProperties = {
//   display: "flex",
//   alignItems: "center",
//   gap: "6px"
// };

const employmentBadgeStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
  padding: "6px 9px",
  background: "#f1f5f9",
  color: "#475569",
  borderRadius: "6px",
  whiteSpace: "nowrap",
  fontSize: "11px"
};

const employeeStatusStyle: React.CSSProperties = {
  display: "inline-block",
  padding: "6px 9px",
  borderRadius: "6px",
  fontSize: "11px",
  fontWeight: 700,
  textTransform: "capitalize",
  whiteSpace: "nowrap"
};

const emptyEmployeesStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "10px",
  padding: "40px 15px",
  color: "#718096",
  background: "#f8faff",
  border: "1px dashed #dce5f2",
  borderRadius: "10px",
  textAlign: "center"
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
  gap: "7px",
  padding: "8px 12px",
  border: "1px solid #dce5f2",
  borderRadius: "7px",
  background: "#f5f8ff",
  color: "#2866d5",
  fontSize: "13px",
  fontWeight: 600,
  cursor: "pointer"
};

const suspendButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "9px 12px",
  border: "1px solid #f2c6c6",
  borderRadius: "7px",
  background: "#fff5f5",
  color: "#c0392b",
  fontSize: "13px",
  fontWeight: 600,
  cursor: "pointer"
};

const activateButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "9px 12px",
  border: "1px solid #b9e5cb",
  borderRadius: "7px",
  background: "#f0fff5",
  color: "#218653",
  fontSize: "13px",
  fontWeight: 600,
  cursor: "pointer"
};

const closeButtonStyle: React.CSSProperties = {
  background: "#3479eb",
  color: "#ffffff",
  border: "none",
  borderRadius: "8px",
  padding: "11px 24px",
  fontWeight: 600,
  cursor: "pointer"
};

const successMessageStyle: React.CSSProperties = {
  padding: "12px 16px",
  marginBottom: "15px",
  background: "#effff5",
  color: "#218653",
  borderRadius: "8px",
  fontSize: "14px"
};

const errorMessageStyle: React.CSSProperties = {
  padding: "12px 16px",
  marginBottom: "15px",
  background: "#fff1f1",
  color: "#c0392b",
  borderRadius: "8px",
  fontSize: "14px"
};

export default PlatformDashboard;
