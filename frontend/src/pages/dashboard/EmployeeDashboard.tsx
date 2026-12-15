
import logo from "../../assets/logoname.webp";
import { useCallback, useEffect, useState } from "react";
import { usePermissions } from "../../context/PermissionContext";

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
    Clock3,
    UserCheck,
    X,
    ChevronDown,
    UserRound,
    FileText,
    CalendarDays,
    FileCheck,
    LogIn,
    Mail,
    RefreshCw,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Dashboard.css";

interface Employee {
    id: string;
    employeeNumber?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    designation?: { name?: string };
    department?: { name?: string };
    dateOfJoining?: string;
}

interface AttendanceBreak {
    id: string;
    startedAt: string;
    endedAt: string | null;
}

interface AttendanceRecord {
    id: string;
    dateKey: string;
    checkInAt: string | null;
    checkOutAt: string | null;
    workedMinutes: number;
    status: string;
    breaks: AttendanceBreak[];
}

const getDateKey = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const formatTime = (value?: string | null) => {
    if (!value) return "--:--";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "--:--";

    return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatMinutes = (minutes = 0) => {
    const safeMinutes = Math.max(0, Math.floor(minutes));
    const hours = Math.floor(safeMinutes / 60);
    const remainingMinutes = safeMinutes % 60;

    return `${hours}h ${remainingMinutes}m`;
};

const formatDate = (value?: string | null) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};

const calculateLiveWorkingMinutes = (
    attendance: AttendanceRecord | null,
    now: number
) => {
    if (!attendance?.checkInAt) return 0;

    const checkIn = new Date(attendance.checkInAt).getTime();

    if (Number.isNaN(checkIn)) return 0;

    const endTime = attendance.checkOutAt
        ? new Date(attendance.checkOutAt).getTime()
        : now;

    if (Number.isNaN(endTime)) return 0;

    const grossMinutes = Math.max(
        0,
        Math.floor((endTime - checkIn) / 60000)
    );

    const breakMinutes = (attendance.breaks || []).reduce(
        (total, item) => {
            const start = new Date(item.startedAt).getTime();

            if (Number.isNaN(start)) return total;

            const end = item.endedAt
                ? new Date(item.endedAt).getTime()
                : attendance.checkOutAt
                    ? endTime
                    : now;

            if (Number.isNaN(end)) return total;

            return total + Math.max(
                0,
                Math.floor((end - start) / 60000)
            );
        },
        0
    );

    return Math.max(0, grossMinutes - breakMinutes);
};

function EmployeeDashboard() {
    const navigate = useNavigate();

    const {
        loading: permissionLoading,
        hasPermission,
    } = usePermissions();

    // Sidebar states
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [recruitmentOpen, setRecruitmentOpen] = useState(false);
    const [leaveOpen, setLeaveOpen] = useState(false);

    // Dashboard states
    const [employee, setEmployee] = useState<Employee | null>(null);
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

    const [dashboardLoading, setDashboardLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const [error, setError] = useState("");
    const [currentTime, setCurrentTime] = useState(Date.now());

    // Automatically track the current date
    const [today, setToday] = useState(() => getDateKey(new Date()));

    // Permission checks
    const canReadAttendance = hasPermission("ATTENDANCE:READ");
    const canCheckIn = hasPermission("ATTENDANCE:CREATE");
    const canCheckOut = hasPermission("ATTENDANCE:UPDATE");

    const canReadProfile = hasPermission("PROFILE:READ_OWN");
    const canUpdateProfile = hasPermission("PROFILE:UPDATE_OWN");

    const canReadLeaves = hasPermission("LEAVE:READ");
    const canApproveLeaves = hasPermission("LEAVE:APPROVE");

    const canReadPayslips = hasPermission("PAYROLL:READ");

    const canReadEmployees = hasPermission("EMPLOYEE:READ");
    const canReadDepartments = hasPermission("DEPARTMENT:READ");
    const canReadDesignations = hasPermission("DESIGNATION:READ");

    const canReadRecruitment =
        hasPermission("RECRUITMENT:READ") ||
        hasPermission("CANDIDATE:READ");

    const canReadLeaveSetup = hasPermission("LEAVE_TYPE:READ");

    const canUseAttendance =
        canReadAttendance || canCheckIn || canCheckOut;

    // Load employee dashboard data
    const loadDashboard = useCallback(async (silent = false) => {
        if (permissionLoading) return;

        try {
            if (!silent) {
                setDashboardLoading(true);
            }

            setError("");

            const requests: Promise<any>[] = [];
            const requestTypes: string[] = [];

            if (canReadProfile) {
                requests.push(api.get("/employees/me"));
                requestTypes.push("profile");
            }

            if (canReadAttendance) {
                const fromDate = new Date();
                fromDate.setDate(fromDate.getDate() - 6);

                requests.push(
                    api.get("/attendance/me", {
                        params: {
                            from: getDateKey(fromDate),
                            to: today,
                        },
                    })
                );

                requestTypes.push("attendance");
            }

            const responses = await Promise.all(requests);

            responses.forEach((response, index) => {
                const type = requestTypes[index];
                const data = response.data?.data;

                if (type === "profile") {
                    setEmployee(data || null);
                }

                if (type === "attendance") {
                    const records = Array.isArray(data)
                        ? data
                        : Array.isArray(data?.records)
                            ? data.records
                            : [];

                    setAttendance(records);
                }
            });

            if (!canReadProfile) {
                setEmployee(null);
            }

            if (!canReadAttendance) {
                setAttendance([]);
            }
        } catch (err: any) {
            console.error("Employee dashboard error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load your dashboard. Please try again."
            );
        } finally {
            if (!silent) {
                setDashboardLoading(false);
            }
        }
    }, [
        permissionLoading,
        canReadProfile,
        canReadAttendance,
        today,
    ]);

    // Initial dashboard load and refresh when the date changes
    useEffect(() => {
        if (!permissionLoading) {
            void loadDashboard();
        }
    }, [permissionLoading, loadDashboard]);

    // Automatic attendance refresh every 30 seconds
    useEffect(() => {
        if (permissionLoading || !canReadAttendance) return;

        const interval = window.setInterval(() => {
            void loadDashboard(true);
        }, 30000);

        return () => window.clearInterval(interval);
    }, [permissionLoading, canReadAttendance, loadDashboard]);

    // Detect a new day
    useEffect(() => {
        const interval = window.setInterval(() => {
            const currentDate = getDateKey(new Date());

            setToday((previousDate) =>
                previousDate === currentDate
                    ? previousDate
                    : currentDate
            );
        }, 10000);

        return () => window.clearInterval(interval);
    }, []);

    // Update live clock every second
    useEffect(() => {
        const interval = window.setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);

        return () => window.clearInterval(interval);
    }, []);

    // Today's attendance
    const todayAttendance =
        attendance.find((record) => record.dateKey === today) || null;

    const hasCheckedIn = Boolean(todayAttendance?.checkInAt);
    const hasCheckedOut = Boolean(todayAttendance?.checkOutAt);

    // Calculate live working time
    const workedMinutes = calculateLiveWorkingMinutes(
        todayAttendance,
        currentTime
    );

    // Check-in and check-out availability
    const canPerformCheckIn =
        canReadAttendance &&
        canCheckIn &&
        !hasCheckedIn;

    const canPerformCheckOut =
        canReadAttendance &&
        canCheckOut &&
        hasCheckedIn &&
        !hasCheckedOut;

    const fullName = employee
        ? `${employee.firstName || ""} ${employee.lastName || ""}`.trim()
        : "Employee";

    const firstName = employee?.firstName || "there";

    // Check-in / Check-out action
    const handleAttendanceAction = async (
        action: "check-in" | "check-out"
    ) => {
        if (actionLoading) return;

        if (action === "check-in" && !canPerformCheckIn) return;
        if (action === "check-out" && !canPerformCheckOut) return;

        if (!canReadAttendance) {
            setError(
                "Attendance read permission is required to verify your attendance."
            );
            return;
        }

        try {
            setActionLoading(true);
            setError("");

            await api.post(`/attendance/${action}`);

            await loadDashboard(true);
        } catch (err: any) {
            console.error(`${action} error:`, err);

            setError(
                err.response?.data?.message ||
                `Unable to ${action}. Please try again.`
            );

            await loadDashboard(true);
        } finally {
            setActionLoading(false);
        }
    };

    // Logout
    const handleLogout = () => {
        sessionStorage.removeItem("accessToken");
        sessionStorage.removeItem("userRole");
        sessionStorage.removeItem("sessionType");

        navigate("/");
    };

    // Sidebar navigation
    const menuItems = [
        {
            label: "Dashboard",
            icon: LayoutDashboard,
            path: "/dashboard",
            visible: true,
        },
        {
            label: "Employees",
            icon: Users,
            path: "/employees",
            visible: canReadEmployees,
        },
        {
            label: "Departments",
            icon: Building2,
            path: "/departments",
            visible: canReadDepartments,
        },
        {
            label: "Designations",
            icon: BriefcaseBusiness,
            path: "/designations",
            visible: canReadDesignations,
        },
        {
            label: "Attendance",
            icon: CalendarCheck,
            path: "/employee/attendance",
            visible: canReadAttendance,
        },
        {
            label: "Payroll",
            icon: Wallet,
            path: "/employee/payslips",
            visible: canReadPayslips,
        },
    ];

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

    // Loading screen
    if (permissionLoading || dashboardLoading) {
        return (
            <div className="employee-loading">
                <RefreshCw className="loading-icon" size={28} />
                <p>Loading your workspace...</p>
            </div>
        );
    }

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
            <aside
                className={`dashboard-sidebar ${
                    sidebarOpen ? "open" : ""
                }`}
            >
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

                <div className="workspace-label">
                    WORKSPACE
                </div>

                <nav className="sidebar-menu">

                    {/* Main menu */}
                    {menuItems.map((item) => {
                        if (!item.visible) return null;

                        const Icon = item.icon;

                        return (
                            <button
                                key={item.label}
                                className={`sidebar-link ${
                                    item.label === "Dashboard" ? "active" : ""
                                }`}
                                onClick={() => {
                                    setSidebarOpen(false);
                                    navigate(item.path);
                                }}
                            >
                                <Icon size={19} />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}

                    {/* Recruitment menu */}
                    {canReadRecruitment && (
                        <>
                            <button
                                className={`sidebar-link recruitment-toggle ${
                                    recruitmentOpen ? "active" : ""
                                }`}
                                onClick={() =>
                                    setRecruitmentOpen((previous) => !previous)
                                }
                                aria-expanded={recruitmentOpen}
                            >
                                <BriefcaseBusiness size={19} />
                                <span>Recruitment</span>

                                <ChevronDown
                                    size={16}
                                    className={`recruitment-chevron ${
                                        recruitmentOpen ? "rotated" : ""
                                    }`}
                                />
                            </button>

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
                        </>
                    )}

                    {/* Leave menu */}
                    {canReadLeaves && (
                        <>
                            <button
                                className={`sidebar-link recruitment-toggle ${
                                    leaveOpen ? "active" : ""
                                }`}
                                onClick={() =>
                                    setLeaveOpen((previous) => !previous)
                                }
                                aria-expanded={leaveOpen}
                            >
                                <CalendarDays size={19} />
                                <span>Leave Management</span>

                                <ChevronDown
                                    size={16}
                                    className={`recruitment-chevron ${
                                        leaveOpen ? "rotated" : ""
                                    }`}
                                />
                            </button>

                            {leaveOpen && (
                                <div className="recruitment-submenu">

                                    <button
                                        className="recruitment-submenu-link"
                                        onClick={() => {
                                            setSidebarOpen(false);
                                            navigate("/leaves");
                                        }}
                                    >
                                        <FileText size={16} />
                                        <span>My Leaves</span>
                                    </button>

                                    {canApproveLeaves && (
                                        <button
                                            className="recruitment-submenu-link"
                                            onClick={() => {
                                                setSidebarOpen(false);
                                                navigate("/hr/leaves");
                                            }}
                                        >
                                            <CalendarCheck size={16} />
                                            <span>Leave Management</span>
                                        </button>
                                    )}

                                    {canReadLeaveSetup && (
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
                                    )}

                                </div>
                            )}
                        </>
                    )}

                    {/* My Profile */}
                    {canReadProfile && (
                        <button
                            className="sidebar-link"
                            onClick={() => {
                                setSidebarOpen(false);
                                navigate("/employee/profile");
                            }}
                        >
                            <UserRound size={19} />
                            <span>My Profile</span>
                        </button>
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
                                Workspace / Employee Overview
                            </div>

                            <h2>Dashboard</h2>
                        </div>

                    </div>

                    <div className="header-right">

                        

                        <div className="profile-avatar">
                            {fullName.charAt(0).toUpperCase()}
                        </div>

                        <div className="profile-info">
                            <strong>{fullName}</strong>
                            <span>EMPLOYEE</span>
                        </div>

                    </div>

                </header>

                {/* Dashboard content */}
                <div className="dashboard-content">

                    {/* Welcome section */}
                    <div className="welcome-section">

                        <div>
                            <span className="welcome-label">
                                EMPLOYEE OVERVIEW
                            </span>

                            <h1>
                                Welcome back, {firstName}! 👋
                            </h1>

                            <p>
                                Here's what's happening in your workspace today.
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

                    {/* Error message */}
                    {error && (
                        <div className="employee-error">
                            {error}

                            <button onClick={() => void loadDashboard()}>
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Personal statistics */}
                    {canReadAttendance && (
                        <section className="stats-grid">

                            <div className="stat-card">
                                <div className="stat-top">
                                    <span>Working Time Today</span>

                                    <div className="stat-icon purple">
                                        <Clock3 size={21} />
                                    </div>
                                </div>

                                <h2>{formatMinutes(workedMinutes)}</h2>

                                <div className="stat-description">
                                    Live working time
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-top">
                                    <span>Check In</span>

                                    <div className="stat-icon green">
                                        <LogIn size={21} />
                                    </div>
                                </div>

                                <h2>
                                    {formatTime(todayAttendance?.checkInAt)}
                                </h2>

                                <div className="stat-description">
                                    Today's arrival time
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-top">
                                    <span>Check Out</span>

                                    <div className="stat-icon orange">
                                        <LogOut size={21} />
                                    </div>
                                </div>

                                <h2>
                                    {formatTime(todayAttendance?.checkOutAt)}
                                </h2>

                                <div className="stat-description">
                                    Today's departure time
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-top">
                                    <span>Attendance Status</span>

                                    <div className="stat-icon blue">
                                        <UserCheck size={21} />
                                    </div>
                                </div>

                                <h2>
                                    {todayAttendance?.status || "Not recorded"}
                                </h2>

                                <div className="stat-description">
                                    Today's attendance
                                </div>
                            </div>

                        </section>
                    )}

                    {/* Attendance and quick actions */}
                    <section className="dashboard-bottom-grid">

                        {canUseAttendance && (
                            <div className="dashboard-card activity-card">

                                <div className="card-heading">
                                    <div>
                                        <h3>Today's Attendance</h3>
                                        <p>Your daily attendance information</p>
                                    </div>

                                    <Clock3 size={20} />
                                </div>

                                {canReadAttendance && (
                                    <div className="activity-list">

                                        <div className="activity-item">
                                            <div className="activity-avatar">
                                                <LogIn size={18} />
                                            </div>

                                            <div className="activity-details">
                                                <strong>Check In</strong>

                                                <span>
                                                    {formatTime(todayAttendance?.checkInAt)}
                                                </span>
                                            </div>

                                            <div className="activity-meta">
                                                <span className="activity-date">
                                                    {hasCheckedIn ? "Recorded" : "Pending"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="activity-item">
                                            <div className="activity-avatar">
                                                <LogOut size={18} />
                                            </div>

                                            <div className="activity-details">
                                                <strong>Check Out</strong>

                                                <span>
                                                    {formatTime(todayAttendance?.checkOutAt)}
                                                </span>
                                            </div>

                                            <div className="activity-meta">
                                                <span className="activity-date">
                                                    {hasCheckedOut ? "Recorded" : "Pending"}
                                                </span>
                                            </div>
                                        </div>

                                    </div>
                                )}

                                {/* Check-in and Check-out buttons */}
                                <div className="attendance-action-row">

                                    <button
                                        type="button"
                                        className={`attendance-btn checkin-btn ${
                                            hasCheckedIn ? "completed" : ""
                                        }`}
                                        disabled={
                                            actionLoading ||
                                            !canPerformCheckIn
                                        }
                                        onClick={() =>
                                            void handleAttendanceAction("check-in")
                                        }
                                    >
                                        <LogIn size={19} />

                                        {actionLoading
                                            ? "Please wait..."
                                            : hasCheckedIn
                                                ? "Checked In ✓"
                                                : "Check In"}
                                    </button>

                                    <button
                                        type="button"
                                        className={`attendance-btn checkout-btn ${
                                            hasCheckedOut ? "completed" : ""
                                        }`}
                                        disabled={
                                            actionLoading ||
                                            !canPerformCheckOut
                                        }
                                        onClick={() =>
                                            void handleAttendanceAction("check-out")
                                        }
                                    >
                                        <LogOut size={19} />

                                        {actionLoading
                                            ? "Please wait..."
                                            : hasCheckedOut
                                                ? "Checked Out ✓"
                                                : "Check Out"}
                                    </button>

                                </div>

                            </div>
                        )}

                        {/* Quick actions */}
                        <div className="dashboard-card quick-actions-card">

                            <div className="card-heading">
                                <div>
                                    <h3>Quick Actions</h3>
                                    <p>Frequently used employee modules</p>
                                </div>
                            </div>

                            {canReadAttendance && (
                                <button
                                    className="quick-action"
                                    onClick={() =>
                                        navigate("/employee/attendance")
                                    }
                                >
                                    <div className="quick-icon green">
                                        <CalendarCheck size={19} />
                                    </div>

                                    <span>My Attendance Records</span>
                                </button>
                            )}

                            {canReadLeaves && (
                                <button
                                    className="quick-action"
                                    onClick={() => navigate("/leaves")}
                                >
                                    <div className="quick-icon purple">
                                        <CalendarDays size={19} />
                                    </div>

                                    <span>My Leave Requests</span>
                                </button>
                            )}

                            {canReadPayslips && (
                                <button
                                    className="quick-action"
                                    onClick={() =>
                                        navigate("/employee/payslips")
                                    }
                                >
                                    <div className="quick-icon blue">
                                        <Wallet size={19} />
                                    </div>

                                    <span>My Payslips</span>
                                </button>
                            )}

                            {canReadProfile && (
                                <button
                                    className="quick-action"
                                    onClick={() =>
                                        navigate("/employee/profile")
                                    }
                                >
                                    <div className="quick-icon green">
                                        <UserRound size={19} />
                                    </div>

                                    <span>My Profile</span>
                                </button>
                            )}

                        </div>

                    </section>

                    {/* Recent attendance */}
                    {canReadAttendance && (
                        <section className="dashboard-card employee-information-card">

                            <div className="card-heading">
                                <div>
                                    <h3>Recent Attendance Activity</h3>
                                    <p>
                                        Your attendance records for the last seven days
                                    </p>
                                </div>

                                <Clock3 size={20} />
                            </div>

                            <div className="activity-list">

                                {attendance.length === 0 ? (
                                    <div className="empty-activity">
                                        <div className="empty-icon">
                                            <CalendarCheck size={25} />
                                        </div>

                                        <strong>
                                            No attendance records yet
                                        </strong>

                                        <span>
                                            Your attendance activity will appear here.
                                        </span>
                                    </div>
                                ) : (
                                    attendance.map((record) => (
                                        <div
                                            className="activity-item"
                                            key={record.id}
                                        >
                                            <div className="activity-avatar">
                                                <CalendarCheck size={18} />
                                            </div>

                                            <div className="activity-details">
                                                <strong>
                                                    {formatDate(record.dateKey)}
                                                </strong>

                                                <span>
                                                    In: {formatTime(record.checkInAt)}
                                                    {" · "}
                                                    Out: {formatTime(record.checkOutAt)}
                                                </span>
                                            </div>

                                            <div className="activity-meta">
                                                <span
                                                    className={`activity-status ${
                                                        (record.status || "absent").toLowerCase()
                                                    }`}
                                                >
                                                    {(record.status || "NOT RECORDED").replace("_", " ")}
                                                </span>

                                                <span className="activity-date">
                                                    {formatMinutes(record.workedMinutes || 0)}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}

                            </div>

                        </section>
                    )}

                    {/* Employee information */}
                    {canReadProfile && (
                        <section className="dashboard-card employee-information-card">

                            <div className="card-heading">
                                <div>
                                    <h3>My Information</h3>
                                    <p>Your employee details</p>
                                </div>

                                <UserRound size={20} />
                            </div>

                            <div className="employee-information-grid">

                                <div className="activity-item">
                                    <div className="activity-avatar">
                                        <UserRound size={18} />
                                    </div>

                                    <div className="activity-details">
                                        <strong>Full Name</strong>
                                        <span>{fullName}</span>
                                    </div>
                                </div>

                                <div className="activity-item">
                                    <div className="activity-avatar">
                                        <Users size={18} />
                                    </div>

                                    <div className="activity-details">
                                        <strong>Employee ID</strong>
                                        <span>
                                            {employee?.employeeNumber || "Not available"}
                                        </span>
                                    </div>
                                </div>

                                <div className="activity-item">
                                    <div className="activity-avatar">
                                        <Mail size={18} />
                                    </div>

                                    <div className="activity-details">
                                        <strong>Email</strong>
                                        <span>
                                            {employee?.email || "Not available"}
                                        </span>
                                    </div>
                                </div>

                                <div className="activity-item">
                                    <div className="activity-avatar">
                                        <BriefcaseBusiness size={18} />
                                    </div>

                                    <div className="activity-details">
                                        <strong>Designation</strong>
                                        <span>
                                            {employee?.designation?.name || "Not available"}
                                        </span>
                                    </div>
                                </div>

                                <div className="activity-item">
                                    <div className="activity-avatar">
                                        <Building2 size={18} />
                                    </div>

                                    <div className="activity-details">
                                        <strong>Department</strong>
                                        <span>
                                            {employee?.department?.name || "Not available"}
                                        </span>
                                    </div>
                                </div>

                                <div className="activity-item">
                                    <div className="activity-avatar">
                                        <CalendarDays size={18} />
                                    </div>

                                    <div className="activity-details">
                                        <strong>Date of Joining</strong>
                                        <span>
                                            {formatDate(employee?.dateOfJoining)}
                                        </span>
                                    </div>
                                </div>

                                <div className="activity-item">
                                    <div className="activity-avatar">
                                        <Mail size={18} />
                                    </div>

                                    <div className="activity-details">
                                        <strong>Phone</strong>
                                        <span>
                                            {employee?.phone || "Not available"}
                                        </span>
                                    </div>
                                </div>

                            </div>

                            {canUpdateProfile && (
                                <button
                                    className="quick-action"
                                    onClick={() =>
                                        navigate("/employee/profile")
                                    }
                                >
                                    <div className="quick-icon blue">
                                        <UserRound size={19} />
                                    </div>

                                    <span>Edit My Profile</span>
                                </button>
                            )}

                        </section>
                    )}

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

export default EmployeeDashboard;
