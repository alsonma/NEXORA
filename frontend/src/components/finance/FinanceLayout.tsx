
import { useState } from "react";
import { Outlet } from "react-router-dom";

import FinanceSidebar from "./FinanceSidebar";
import FinanceHeader from "./FinanceHeader";

import "./FinanceLayout.css";

function FinanceLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="finance-layout">
      <FinanceSidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

      <main className="finance-main">
        <FinanceHeader
          onMenuClick={() => setSidebarOpen(true)}
        />

        <div className="finance-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default FinanceLayout;
