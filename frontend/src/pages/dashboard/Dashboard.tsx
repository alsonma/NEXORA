
import {
    LayoutDashboard,
    Users,
    Building2,
    BriefcaseBusiness,
    CalendarCheck,
    Wallet,
    Settings,
    Menu,
    LogOut,
    TrendingUp,
    Clock3,
    UserCheck,
    X,
    ChevronDown,
    UserRound,
    FileText,
    CalendarDays,
    FileCheck,
    Upload,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";
import logo from "../../assets/logoname.webp";
import financelogo from "../../assets/red logo.png";
import saleslogo from "../../assets/green logo.png";
import api from "../../services/api";

type AttendanceActivity = {
    id: string;
    dateKey: string;
    checkInAt: string | null;
    checkOutAt: string | null;
    status: string;
    employee: {
        firstName: string;
        lastName: string;
        employeeNumber: string;
    };
};

function Dashboard() {
    const navigate = useNavigate();

    const role = sessionStorage.getItem("userRole") || "ADMIN";

    const [companyName, setCompanyName] = useState("Company");
    const [leaveOpen, setLeaveOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [recruitmentOpen, setRecruitmentOpen] = useState(false);

    const [totalEmployees, setTotalEmployees] = useState<number | null>(null);
    const [totalDepartments, setTotalDepartments] = useState<number | null>(null);
    const [presentToday, setPresentToday] = useState<number | null>(null);
    const [attendanceRate, setAttendanceRate] = useState<number | null>(null);
    const [recentActivities, setRecentActivities] = useState<AttendanceActivity[]>([]);

    // Fetch company name for administrator
    useEffect(() => {
        const fetchCompanyName = async () => {
            try {
                const response = await api.get("/platform/tenants/my-profile");

                setCompanyName(
                    response.data.data.name || "Company"
                );
            } catch (error) {
                console.error("Failed to load company name:", error);
            }
        };

        if (role === "ADMIN") {
            fetchCompanyName();
        }
    }, [role]);

    // Fetch dashboard data
    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [
                    employeeResponse,
                    departmentResponse,
                    attendanceResponse,
                    activityResponse
                ] = await Promise.all([
                    api.get("/employees/dashboard/summary"),
                    api.get("/departments"),
                    api.get("/attendance/dashboard"),
                    api.get("/attendance?page=1&limit=5")
                ]);

                const employeeData = employeeResponse.data.data;
                const attendanceData = attendanceResponse.data.data;
                const activityData = activityResponse.data.data;

                setTotalEmployees(employeeData.totalEmployees);
                setRecentActivities(activityData);

                setTotalDepartments(departmentResponse.data.count);

                const attended =
                    attendanceData.present +
                    attendanceData.late +
                    attendanceData.halfDay;

                setPresentToday(attended);

                const rate = attendanceData.totalEmployees > 0
                    ? (attended / attendanceData.totalEmployees) * 100
                    : 0;

                setAttendanceRate(Number(rate.toFixed(1)));

            } catch (error) {
                console.error("Failed to load dashboard data:", error);
            }
        };

        fetchDashboardData();
    }, []);

    const handleLogout = () => {
        sessionStorage.removeItem("accessToken");
        sessionStorage.removeItem("userRole");
        navigate("/");
    };

    const handleCompanyProfile = () => {
        navigate("/company-profile");
    };

    // Main sidebar navigation
    const menuItems = [
        {
            label: "Dashboard",
            icon: LayoutDashboard,
            active: true,
            path: "/dashboard"
        },
        {
            label: "Employees",
            icon: Users,
            path: "/employees"
        },
        {
            label: "Departments",
            icon: Building2,
            path: "/departments"
        },
        {
            label: "Designations",
            icon: BriefcaseBusiness,
            path: "/designations"
        },
        {
            label: "Attendance",
            icon: CalendarCheck,
            path: "/attendance"
        },
        {
            label: "Payroll",
            icon: Wallet,
            path: "/payroll"
        },
    ];

    // Recruitment submenu navigation
    const recruitmentItems = [
        {
            label: "Recruitment Dashboard",
            icon: LayoutDashboard,
            path: "/hr/recruitment",
        },
        {
            label: "Candidates",
            icon: UserRound,
            path: "/hr/recruitment/candidates",
        },
        {
            label: "Applications",
            icon: FileText,
            path: "/hr/recruitment/applications",
        },
        {
            label: "Interviews",
            icon: CalendarDays,
            path: "/hr/recruitment/interviews",
        },
        {
            label: "Job Offers",
            icon: FileCheck,
            path: "/hr/recruitment/offers",
        },
    ];

    return (
        <div className="dashboard-layout">

            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`}>

                <div className="dashboard-brand">
                    <img
                        src={logo}
                        alt="NEXORA"
                        className="dashboard-logo"
                    />

                    <button
                        className="mobile-close"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close menu"
                    >
                        <X size={21} />
                    </button>
                </div>

                <button
                    className="sidebar-link finance-entry"
                    onClick={() => {
                        setSidebarOpen(false);
                        navigate("/finance");
                    }}
                >
                    <img
                        src={financelogo}
                        alt="Finance"
                        className="finance-logo"
                    />
                    <span>Finance</span>
                </button>
                <button
                    className="sidebar-link finance-entry"
                    onClick={() => {
                        setSidebarOpen(false);
                        navigate("/sales");
                    }}
                >
                    <img
                        src={saleslogo}
                        alt="Sales"
                        className="finance-logo"
                    />
                    <span>Sales</span>
                </button>

                <div className="workspace-label">
                   HR WORKSPACE
                </div>

                <nav className="sidebar-menu">

                    {/* Main navigation */}
                    {menuItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <button
                                key={item.label}
                                className={`sidebar-link ${item.active ? "active" : ""}`}
                                onClick={() => {
                                    setSidebarOpen(false);

                                    if (item.path) {
                                        navigate(item.path);
                                    }
                                }}
                            >
                                <Icon size={19} />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}

                    {/* Recruitment parent menu */}
                    <button
                        className={`sidebar-link recruitment-toggle ${recruitmentOpen ? "active" : ""}`}
                        onClick={() => {
                            setRecruitmentOpen((previous) => !previous);
                        }}
                        aria-expanded={recruitmentOpen}
                    >
                        <BriefcaseBusiness size={19} />

                        <span>Recruitment</span>

                        <ChevronDown
                            size={16}
                            className={`recruitment-chevron ${recruitmentOpen ? "rotated" : ""}`}
                        />
                    </button>

                    {/* Recruitment submenu */}
                    {recruitmentOpen && (
                        <div className="recruitment-submenu">

                            {recruitmentItems.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <button
                                        key={item.label}
                                        className="recruitment-submenu-link"
                                        onClick={() => {
                                            setSidebarOpen(false);
                                            navigate(item.path);
                                        }}
                                    >
                                        <Icon size={16} />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}

                        </div>
                    )}

                    {/* Leave parent menu */}
                    <button
                        className={`sidebar-link recruitment-toggle ${leaveOpen ? "active" : ""}`}
                        onClick={() => setLeaveOpen((previous) => !previous)}
                        aria-expanded={leaveOpen}
                    >
                        <CalendarDays size={19} />
                        <span>Leave Management</span>
                        <ChevronDown
                            size={16}
                            className={`recruitment-chevron ${leaveOpen ? "rotated" : ""}`}
                        />
                    </button>


                    {leaveOpen && (
                        <div className="recruitment-submenu">
                            {(role === "ADMIN" || role === "HR_MANAGER") && (
                                <>
                                    <button
                                        className="recruitment-submenu-link"
                                        onClick={() => {
                                            setSidebarOpen(false);
                                            navigate("/hr/leaves");
                                        }}
                                    >
                                        <FileText size={16} />
                                        <span>Leave Management</span>
                                    </button>

                                    <button
                                        className="recruitment-submenu-link"
                                        onClick={() => {
                                            setSidebarOpen(false);
                                            navigate("/hr/leave-setup");
                                        }}
                                    >
                                        <Settings size={16} />
                                        <span>Leave Setup</span>
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                </nav>

                {/* Sidebar bottom */}
                <div className="sidebar-bottom">

                    <button
                        className="sidebar-link logout-link"
                        onClick={handleLogout}
                    >
                        <LogOut size={19} />
                        <span>Sign out</span>
                    </button>

                    <div className="sidebar-version">
                        <span className="version-dot" />
                        NEXORA · Version 1.0
                    </div>

                </div>

            </aside>

            {/* Main dashboard */}
            <main className="dashboard-main">

                {/* Header */}
                <header className="dashboard-header">

                    <div className="header-left">

                        <button
                            className="mobile-menu"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open menu"
                        >
                            <Menu size={23} />
                        </button>

                        <div>
                            <div className="breadcrumb">
                                Workspace / Overview
                            </div>

                            <h2>Dashboard</h2>
                        </div>

                    </div>

                    {/* Header right */}
                    <div className="header-right">

                        {role === "ADMIN" ? (
                            <div
                                className="profile-avatar"
                                onClick={handleCompanyProfile}
                                role="button"
                                tabIndex={0}
                                aria-label="Open company details and edit page"
                                title="Company Profile"
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        handleCompanyProfile();
                                    }
                                }}
                            >
                                A
                            </div>
                        ) : (
                            <div className="profile-avatar">
                                E
                            </div>
                        )}

                        <div className="profile-info">
                            <strong>
                                {role === "ADMIN" ? companyName : "Employee"}
                            </strong>

                            <span>
                                {role.replace("_", " ")}
                            </span>
                        </div>

                    </div>

                </header>

                {/* Dashboard content */}
                <div className="dashboard-content">

                    {/* Welcome section */}
                    <div className="welcome-section">

                        <div>
                            <span className="welcome-label">
                                OVERVIEW
                            </span>

                            <h1>Welcome to NEXORA 👋</h1>

                            <p>
                                Here's what's happening in your organization today.
                            </p>
                        </div>

                        <div className="date-display">
                            <CalendarCheck size={17} />

                            {new Date().toLocaleDateString("en-IN", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                        </div>

                    </div>

                    {/* Statistics */}
                    <section className="stats-grid">

                        <div className="stat-card">
                            <div className="stat-top">
                                <span>Total Employees</span>

                                <div className="stat-icon blue">
                                    <Users size={21} />
                                </div>
                            </div>

                            <h2>{totalEmployees ?? "—"}</h2>

                            <div className="stat-description">
                                <UserCheck size={15} />
                                Employee records
                            </div>
                        </div>

                        <div className="stat-card">
                            <div className="stat-top">
                                <span>Departments</span>

                                <div className="stat-icon purple">
                                    <Building2 size={21} />
                                </div>
                            </div>

                            <h2>{totalDepartments ?? "—"}</h2>

                            <div className="stat-description">
                                Organization structure
                            </div>
                        </div>

                        <div className="stat-card">
                            <div className="stat-top">
                                <span>Present Today</span>

                                <div className="stat-icon green">
                                    <UserCheck size={21} />
                                </div>
                            </div>

                            <h2>{presentToday ?? "—"}</h2>

                            <div className="stat-description">
                                Attendance overview
                            </div>
                        </div>

                        <div className="stat-card">
                            <div className="stat-top">
                                <span>Attendance Rate</span>

                                <div className="stat-icon orange">
                                    <TrendingUp size={21} />
                                </div>
                            </div>

                            <h2>
                                {attendanceRate !== null
                                    ? `${attendanceRate}%`
                                    : "—"}
                            </h2>

                            <div className="stat-description">
                                Daily attendance
                            </div>
                        </div>

                    </section>

                    {/* Recent activity and quick actions */}
                    <section className="dashboard-bottom-grid">

                        <div className="dashboard-card activity-card">

                            <div className="card-heading">
                                <div>
                                    <h3>Recent Activity</h3>
                                    <p>Latest updates from your workspace</p>
                                </div>

                                <Clock3 size={20} />
                            </div>

                            <div className="activity-list">

                                {recentActivities.length === 0 ? (

                                    <div className="empty-activity">

                                        <div className="empty-icon">
                                            <CalendarCheck size={25} />
                                        </div>

                                        <strong>
                                            No attendance records yet
                                        </strong>

                                        <span>
                                            Recent employee attendance updates will appear here.
                                        </span>

                                    </div>

                                ) : (

                                    recentActivities.map((record) => (

                                        <div
                                            className="activity-item"
                                            key={record.id}
                                        >

                                            <div className="activity-avatar">
                                                {record.employee.firstName
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="activity-details">

                                                <strong>
                                                    {record.employee.firstName}{" "}
                                                    {record.employee.lastName}
                                                </strong>

                                                <span>
                                                    {record.employee.employeeNumber}
                                                    {" · "}

                                                    {record.checkInAt
                                                        ? new Date(
                                                            record.checkInAt
                                                        ).toLocaleTimeString(
                                                            "en-IN",
                                                            {
                                                                hour: "2-digit",
                                                                minute: "2-digit"
                                                            }
                                                        )
                                                        : "No check-in"}
                                                </span>

                                            </div>

                                            <div className="activity-meta">

                                                <span
                                                    className={`activity-status ${record.status.toLowerCase()}`}
                                                >
                                                    {record.status.replace("_", " ")}
                                                </span>

                                                <span className="activity-date">
                                                    {record.dateKey}
                                                </span>

                                            </div>

                                        </div>

                                    ))

                                )}

                            </div>

                        </div>

                        {/* Quick actions */}
                        <div className="dashboard-card quick-actions-card">

                            <div className="card-heading">
                                <div>
                                    <h3>Quick Actions</h3>
                                    <p>Frequently used modules</p>
                                </div>
                            </div>

                            <button
                                className="quick-action"
                                onClick={() => navigate("/employees")}
                            >
                                <div className="quick-icon blue">
                                    <Users size={19} />
                                </div>

                                <span>Manage Employees</span>
                            </button>

                            <button
                                className="quick-action"
                                onClick={() => navigate("/departments")}
                            >
                                <div className="quick-icon purple">
                                    <Building2 size={19} />
                                </div>

                                <span>Organization Setup</span>
                            </button>

                            <button
                                className="quick-action"
                                onClick={() => navigate("/attendance")}
                            >
                                <div className="quick-icon green">
                                    <CalendarCheck size={19} />
                                </div>

                                <span>Attendance Records</span>
                            </button>

                            <button
                                className="quick-action"
                                onClick={() => navigate("/hr/recruitment")}
                            >
                                <div className="quick-icon purple">
                                    <BriefcaseBusiness size={19} />
                                </div>

                                <span>Recruitment Management</span>
                            </button>

                            <button
                                className="quick-action"
                                onClick={() => navigate("/rag/documents")}
                            >
                                <div className="quick-icon green">
                                    <Upload size={19} />
                                </div>

                                <span>Upload Documents</span>
                            </button>

                        </div>

                    </section>

                    {/* Footer */}
                    <footer className="dashboard-footer">
                        <span>
                            © 2026 NEXORA. All rights reserved.
                        </span>

                        <span>
                            Enterprise Resource Planning
                        </span>
                    </footer>

                </div>

            </main>

        </div>
    );
}

export default Dashboard;
