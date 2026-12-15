import logo from "../../assets/logoname.webp";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    Menu,
    X,
    Users,
    CalendarCheck,
    Wallet,
    ShieldCheck,
    BriefcaseBusiness,
    Boxes,
    Factory,
    ClipboardList,
    TrendingUp,
    CheckCircle2,
    Sparkles,
} from "lucide-react";
import "./LandingPage.css";

const features = [
    {
        icon: Users,
        title: "Employee Management",
        description:
            "Manage employee records, departments, designations, and organizational information from one place.",
    },
    {
        icon: CalendarCheck,
        title: "Attendance & Leave",
        description:
            "Track attendance, manage employee check-ins, configure leave policies, and simplify approvals.",
    },
    {
        icon: Wallet,
        title: "Payroll Management",
        description:
            "Organize salary structures, process payroll, and provide employees with accessible payslips.",
    },
    {
        icon: BriefcaseBusiness,
        title: "Recruitment",
        description:
            "Manage candidates, applications, interviews, and recruitment offers through a connected workflow.",
    },
];

const modules = [
    {
        icon: Users,
        name: "Human Resources",
        description: "Employee management, attendance, leave, and recruitment.",
        status: "Available",
        available: true,
    },
    {
        icon: Wallet,
        name: "Payroll",
        description: "Salary structures, payroll processing, and payslips.",
        status: "Available",
        available: true,
    },
    {
        icon: TrendingUp,
        name: "Finance",
        description: "Financial operations, accounts, and reporting.",
        status: "Coming Soon",
        available: false,
    },
    {
        icon: ClipboardList,
        name: "Sales",
        description: "Manage customers, sales operations, and orders.",
        status: "Coming Soon",
        available: false,
    },
    {
        icon: Boxes,
        name: "Inventory",
        description: "Track stock, warehouses, and inventory movements.",
        status: "Coming Soon",
        available: false,
    },
    {
        icon: Factory,
        name: "Manufacturing",
        description: "Plan production workflows and manufacturing operations.",
        status: "Coming Soon",
        available: false,
    },
];

function LandingPage() {
    const [menuOpen, setMenuOpen] = useState(false);

    const closeMenu = () => setMenuOpen(false);

    return (
        <div className="landing-page">
            {/* NAVIGATION */}
            <header className="landing-header">
                <div className="landing-container landing-navbar">
                    <Link to="/" className="landing-brand" onClick={closeMenu}>
                        <img src={logo} alt="NEXORA" className="landing-logo" />
                    </Link>


                    <button
                        type="button"
                        className="mobile-menu-button"
                        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((open) => !open)}
                    >
                        {menuOpen ? <X size={23} /> : <Menu size={23} />}
                    </button>

                    <nav className={`landing-nav ${menuOpen ? "is-open" : ""}`}>
                        <a href="#features" onClick={closeMenu}>
                            Features
                        </a>
                        <a href="#modules" onClick={closeMenu}>
                            Modules
                        </a>
                        <a href="#about" onClick={closeMenu}>
                            About
                        </a>

                        <div className="nav-actions">
                            <Link
                                to="/login"
                                className="nav-login"
                                onClick={closeMenu}
                            >
                                Sign in
                            </Link>
                            <Link
                                to="/register"
                                className="button button-primary nav-register"
                                onClick={closeMenu}
                            >
                                Get started <ArrowRight size={16} />
                            </Link>
                        </div>
                    </nav>
                </div>
            </header>

            <main>
                {/* HERO */}
                <section className="landing-hero">
                    <div className="hero-glow hero-glow-one" />
                    <div className="hero-glow hero-glow-two" />

                    <div className="landing-container hero-content">
                        <div className="hero-copy">
                            <div className="hero-eyebrow">
                                <Sparkles size={15} />
                                <span>One platform. Connected business operations.</span>
                            </div>

                            <h1>
                                Run your business.
                                <br />
                                <span>Move forward.</span>
                            </h1>

                            <p className="hero-description">
                                Meet NEXORA — a unified business management platform
                                designed to simplify your operations, connect your teams,
                                and help your organization grow.
                            </p>

                            <div className="hero-actions">
                                <Link to="/register" className="button button-primary">
                                    Create your company account
                                    <ArrowRight size={18} />
                                </Link>

                                <Link to="/login" className="button button-secondary">
                                    Sign in to NEXORA
                                </Link>
                            </div>

                            <div className="hero-trust">
                                <div className="trust-icon">
                                    <ShieldCheck size={18} />
                                </div>
                                <span>
                                    Built for organizations that want connected operations
                                    and room to scale.
                                </span>
                            </div>
                        </div>

                        <div className="hero-visual" aria-label="NEXORA platform overview">
                            <div className="visual-orbit orbit-one" />
                            <div className="visual-orbit orbit-two" />

                            <div className="dashboard-preview">
                                <div className="preview-topbar">
                                    <div className="preview-brand">
                                        <Link to="/" className="landing-brand" onClick={closeMenu}>
                                            <img src={logo} alt="NEXORA" className="landing-logo" />
                                        </Link>
                                    </div>
                                    <div className="preview-user">
                                        <span />
                                        <span />
                                    </div>
                                </div>

                                <div className="preview-body">
                                    <div className="preview-sidebar">
                                        <span className="sidebar-line active" />
                                        <span className="sidebar-line" />
                                        <span className="sidebar-line" />
                                        <span className="sidebar-line" />
                                        <span className="sidebar-line short" />
                                    </div>

                                    <div className="preview-main">
                                        <div className="preview-heading">
                                            <div>
                                                <span className="preview-kicker">OVERVIEW</span>
                                                <h3>Business dashboard</h3>
                                            </div>
                                            <span className="preview-date">This month</span>
                                        </div>

                                        <div className="preview-stats">
                                            <div className="preview-stat">
                                                <span>Employees</span>
                                                <strong>248</strong>
                                                <small>Organization</small>
                                            </div>
                                            <div className="preview-stat">
                                                <span>Attendance</span>
                                                <strong>94.8%</strong>
                                                <small>Today's overview</small>
                                            </div>
                                        </div>

                                        <div className="preview-chart-card">
                                            <div className="chart-heading">
                                                <span>Team overview</span>
                                                <span className="chart-dot" />
                                            </div>
                                            <div className="preview-chart">
                                                {[35, 52, 43, 72, 58, 82, 66, 92, 74, 100, 80, 88].map(
                                                    (height, index) => (
                                                        <span
                                                            key={index}
                                                            style={{ height: `${height}%` }}
                                                        />
                                                    ),
                                                )}
                                            </div>
                                            <div className="chart-labels">
                                                <span>Jan</span>
                                                <span>Mar</span>
                                                <span>May</span>
                                                <span>Jul</span>
                                                <span>Sep</span>
                                                <span>Nov</span>
                                            </div>
                                        </div>

                                        <div className="preview-bottom">
                                            <div className="preview-bottom-card">
                                                <span className="preview-mini-icon">
                                                    <Users size={15} />
                                                </span>
                                                <div>
                                                    <strong>People</strong>
                                                    <small>Connected teams</small>
                                                </div>
                                            </div>
                                            <div className="preview-bottom-card">
                                                <span className="preview-mini-icon green">
                                                    <CalendarCheck size={15} />
                                                </span>
                                                <div>
                                                    <strong>Operations</strong>
                                                    <small>Organized workflows</small>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="floating-card floating-card-top">
                                <span className="floating-icon">
                                    <CheckCircle2 size={18} />
                                </span>
                                <div>
                                    <strong>Everything connected</strong>
                                    <small>One business platform</small>
                                </div>
                            </div>

                            <div className="floating-card floating-card-bottom">
                                <span className="floating-icon purple">
                                    <Boxes size={18} />
                                </span>
                                <div>
                                    <strong>Built to expand</strong>
                                    <small>Modular ERP architecture</small>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="hero-bottom-line" />
                </section>

                {/* INTRO STRIP */}
                <section className="intro-strip" id="about">
                    <div className="landing-container intro-content">
                        <div>
                            <span className="section-eyebrow">INTRODUCING NEXORA</span>
                            <h2>
                                Your business deserves
                                <br />
                                <span>one connected workspace.</span>
                            </h2>
                        </div>
                        <p>
                            Disconnected tools make everyday work harder. NEXORA brings
                            essential business operations into one platform, with a
                            modular foundation that can grow alongside your organization.
                        </p>
                    </div>
                </section>

                {/* FEATURES */}
                <section className="features-section" id="features">
                    <div className="landing-container">
                        <div className="section-heading">
                            <span className="section-eyebrow">WHAT YOU CAN DO</span>
                            <h2>
                                Essential tools.
                                <br />
                                <span>One seamless experience.</span>
                            </h2>
                            <p>
                                Manage important business activities with connected tools
                                designed to make everyday operations simpler.
                            </p>
                        </div>

                        <div className="features-grid">
                            {features.map((feature, index) => {
                                const Icon = feature.icon;

                                return (
                                    <article className="feature-card" key={feature.title}>
                                        <div className="feature-icon">
                                            <Icon size={23} />
                                        </div>
                                        <span className="feature-number">
                                            0{index + 1}
                                        </span>
                                        <h3>{feature.title}</h3>
                                        <p>{feature.description}</p>
                                        <span className="feature-card-line" />
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* MODULES */}
                <section className="modules-section" id="modules">
                    <div className="landing-container">
                        <div className="modules-heading">
                            <div className="section-heading">
                                <span className="section-eyebrow">A MODULAR PLATFORM</span>
                                <h2>
                                    Start with what you need.
                                    <br />
                                    <span>Expand when you're ready.</span>
                                </h2>
                                <p>
                                    NEXORA is designed around modules, allowing your company
                                    to build its business platform as its needs evolve.
                                </p>
                            </div>

                            <div className="module-heading-note">
                                <Boxes size={22} />
                                <span>More capabilities are being developed.</span>
                            </div>
                        </div>

                        <div className="modules-grid">
                            {modules.map((module) => {
                                const Icon = module.icon;

                                return (
                                    <article
                                        className={`module-card ${module.available ? "module-available" : "module-upcoming"
                                            }`}
                                        key={module.name}
                                    >
                                        <div className="module-card-top">
                                            <div className="module-icon">
                                                <Icon size={22} />
                                            </div>
                                            <span
                                                className={`module-status ${module.available ? "status-available" : "status-upcoming"
                                                    }`}
                                            >
                                                <span />
                                                {module.status}
                                            </span>
                                        </div>

                                        <h3>{module.name}</h3>
                                        <p>{module.description}</p>
                                    </article>
                                );
                            })}
                        </div>

                        <p className="modules-disclaimer">
                            Module availability is controlled by the NEXORA platform.
                            Coming Soon modules are not available for activation yet.
                        </p>
                    </div>
                </section>

                {/* CTA */}
                <section className="cta-section">
                    <div className="landing-container">
                        <div className="cta-card">
                            <div className="cta-decoration cta-decoration-one" />
                            <div className="cta-decoration cta-decoration-two" />

                            <div className="cta-content">
                                <span className="section-eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
                                <h2>
                                    Bring your business
                                    <br />
                                    <span>together with NEXORA.</span>
                                </h2>
                                <p>
                                    Set up your company workspace and take the first step
                                    towards more connected business operations.
                                </p>

                                <div className="cta-actions">
                                    <Link to="/register" className="button button-light">
                                        Register your company
                                        <ArrowRight size={18} />
                                    </Link>
                                    <Link to="/login" className="cta-login">
                                        Already have an account? Sign in
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* FOOTER */}
            <footer className="landing-footer">
                <div className="landing-container footer-main">
                    <div className="footer-brand-block">
                        <Link to="/" className="landing-brand" onClick={closeMenu}>
                            <img src={logo} alt="NEXORA" className="landing-logo" />
                        </Link>

                        <p>
                            A connected platform for managing business operations
                            and building what comes next.
                        </p>
                    </div>

                    <div className="footer-links">
                        <div>
                            <h4>Explore</h4>
                            <a href="#features">Features</a>
                            <a href="#modules">Modules</a>
                            <a href="#about">About NEXORA</a>
                        </div>
                        <div>
                            <h4>Account</h4>
                            <Link to="/login">Sign in</Link>
                            <Link to="/register">Register company</Link>
                        </div>
                    </div>
                </div>

                <div className="landing-container footer-bottom">
                    <span>© {new Date().getFullYear()} NEXORA. All rights reserved.</span>
                    <span>One platform. Connected possibilities.</span>
                </div>
            </footer>
        </div>
    );
}

export default LandingPage;
