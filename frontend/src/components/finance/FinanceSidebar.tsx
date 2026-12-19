
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Wallet,
  BookOpen,
  CalendarDays,
  CreditCard,
  Link2,
  LogOut,
  X,
  FileBarChart,
} from "lucide-react";

import logoname from "../../assets/financelogoname.png";
import hrlogo from "../../assets/nexora_logo_transparent.png";
import saleslogo from "../../assets/green logo.png";

interface FinanceSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navigationItems = [
  {
    label: "Dashboard",
    path: "/finance",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "Chart of Accounts",
    path: "/finance/accounts",
    icon: Wallet,
  },
  {
    label: "Journal Entries",
    path: "/finance/journals",
    icon: BookOpen,
  },
  {
    label: "Fiscal Years",
    path: "/finance/fiscal-years",
    icon: CalendarDays,
  },
  {
    label: "Payments",
    path: "/finance/payments",
    icon: CreditCard,
  },
  {
    label: "Payment Mapping",
    path: "/finance/payment-mapping",
    icon: Link2,
  },
  {
    label: "Payroll Mapping",
    path: "/finance/payroll-mapping",
    icon: Link2,
  },
  {
    label: "Trial Balance",
    path: "/finance/reports/trial-balance",
    icon: FileBarChart,
  },
];

function FinanceSidebar({
  isOpen,
  onClose,
}: FinanceSidebarProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("userRole");
    sessionStorage.removeItem("sessionType");

    navigate("/login", { replace: true });
  };

  return (
    <>
      <aside
        className={`finance-sidebar ${isOpen ? "open" : ""}`}
      >
        <div className="finance-brand">
          <img
            src={logoname}
            alt="NEXORA Finance"
            className="finance-logo"
          />

          <button
            className="finance-mobile-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>
        <div className="finance-module-switcher">
          <button
            className="finance-module-entry"
            onClick={() => {
              onClose();
              navigate("/dashboard");
            }}
          >
            <img src={hrlogo} alt="HR" />
            <span>Human Resource</span>
          </button>

          <button
            className="finance-module-entry"
            onClick={() => {
              onClose();
              navigate("/sales");
            }}
          >
            <img src={saleslogo} alt="Sales" />
            <span>Sales</span>
          </button>
        </div>

        <div className="finance-workspace-label">
          FINANCE WORKSPACE
        </div>

        <nav className="finance-sidebar-menu">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `finance-sidebar-link ${isActive ? "active" : ""
                  }`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="finance-sidebar-bottom">
          <button
            className="finance-sidebar-link finance-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>

          <div className="finance-sidebar-version">
            <span className="finance-version-dot" />
            NEXORA Finance
          </div>
        </div>
      </aside>

      {isOpen && (
        <div
          className="finance-sidebar-overlay"
          onClick={onClose}
        />
      )}
    </>
  );
}

export default FinanceSidebar;
