
import { Menu, Bell } from "lucide-react";
import { useLocation } from "react-router-dom";

interface FinanceHeaderProps {
  onMenuClick: () => void;
}

const pageTitles: Record<string, string> = {
  "/finance": "Finance Dashboard",
  "/finance/accounts": "Chart of Accounts",
  "/finance/journals": "Journal Entries",
  "/finance/fiscal-years": "Fiscal Years",
  "/finance/payments": "Payments",
  "/finance/payroll-mapping": "Payroll Mapping",
  "/finance/settings": "Finance Settings",
};

function FinanceHeader({
  onMenuClick,
}: FinanceHeaderProps) {
  const location = useLocation();

  const pageTitle =
    pageTitles[location.pathname] || "Finance Workspace";

  const userRole =
    sessionStorage.getItem("userRole") || "User";

  return (
    <header className="finance-header">
      <div className="finance-header-left">
        <button
          className="finance-mobile-menu"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={21} />
        </button>

        <div>
          <div className="finance-breadcrumb">
            NEXORA / FINANCE
          </div>

          <h2>{pageTitle}</h2>
        </div>
      </div>

      <div className="finance-header-right">
        <button
          className="finance-notification-button"
          aria-label="Notifications"
          type="button"
        >
          <Bell size={18} />
        </button>

        <div className="finance-profile-avatar">
          {userRole.charAt(0).toUpperCase()}
        </div>

        <div className="finance-profile-info">
          <strong>{userRole}</strong>
          <span>Finance Workspace</span>
        </div>
      </div>
    </header>
  );
}

export default FinanceHeader;
