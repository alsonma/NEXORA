
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import LandingPage from "./pages/public/LandingPage";

import Dashboard from "./pages/dashboard/Dashboard";
import PlatformDashboard from "./pages/platform/PlatformDashboard";
import Employees from "./pages/employees/Employees";
import Departments from "./pages/departments/Departments";
import Designations from "./pages/designations/Designations";
import Attendance from "./pages/attendance/Attendance";

import Payroll from "./pages/payroll/Payroll";
import SalaryStructures from "./pages/payroll/SalaryStructures";
import GeneratePayroll from "./pages/payroll/GeneratePayroll";
import PayrollProcessing from "./pages/payroll/PayrollProcessing";
import Payslips from "./pages/payroll/Payslips";

import AcceptInvitation from "./pages/auth/AcceptInvitation";

import EmployeeDashboard from "./pages/dashboard/EmployeeDashboard";
import EmployeeAttendance from "./pages/employee/EmployeeAttendance";
import EmployeePayslips from "./pages/employee/EmployeePayslips";
import EmployeeProfile from "./pages/employee/EmployeeProfile";

import CompanyProfile from "./pages/company/CompanyProfile";

import LeaveDashboard from "./pages/Leave/LeaveDashboard";
import HRLeaveManagement from "./pages/HRLeaveManagement/HRLeaveManagement";
import HRLeaveSetup from "./pages/HRLeaveSetup/HRLeaveSetup";

import RecruitmentDashboard from "./pages/RecruitmentDashboard/RecruitmentDashboard";
import CandidateManagement from "./pages/CandidateManagement/CandidateManagement";
import ApplicationManagement from "./pages/ApplicationManagement/ApplicationManagement";
import InterviewManagement from "./pages/InterviewManagement/InterviewManagement";
import OfferManagement from "./pages/OfferManagement/OfferManagement";
import RAGDocuments from "./pages/rag/RAGDocuments";
import FinanceLayout from "./components/finance/FinanceLayout";
import FinanceDashboard from "./pages/finance/dashboard/FinanceDashboard";
import FinanceAccounts from "./pages/finance/accounts/FinanceAccounts";
import FinanceJournals from "./pages/finance/journals/FinanceJournals";
import FinanceFiscalYears from "./pages/finance/fiscal-years/FinanceFiscalYears";
import PayrollAccountMappingPage from "./pages/payroll/PayrollAccountMapping";
import FinancePayments from "./pages/finance/payments/FinancePayments";
import FinanceTrialBalance from "./pages/finance/reports/FinanceTrialBalance";
import FinancePaymentMapping from "./pages/finance/payment-mapping/FinancePaymentMapping";

import { PermissionProvider } from "./context/PermissionContext";

// ==========================================
// TENANT PROTECTED ROUTE
// ==========================================

function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = sessionStorage.getItem("accessToken");
  const sessionType = sessionStorage.getItem("sessionType");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (sessionType !== "TENANT") {
    return <Navigate to="/platform/dashboard" replace />;
  }

  return (
    <PermissionProvider>
      {children}
    </PermissionProvider>
  );
}

// ==========================================
// ADMIN-ONLY ROUTE
// ==========================================

function AdminProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const role = sessionStorage.getItem("userRole")?.toUpperCase();

  if (role !== "ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ==========================================
// PLATFORM PROTECTED ROUTE
// ==========================================

function PlatformProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = sessionStorage.getItem("accessToken");
  const sessionType = sessionStorage.getItem("sessionType");
  const role = sessionStorage.getItem("userRole")?.toUpperCase();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (sessionType !== "PLATFORM" || role !== "SUPER_ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ==========================================
// ROLE-BASED DASHBOARD
// ==========================================

function RoleBasedDashboard() {
  const role = sessionStorage.getItem("userRole")?.toUpperCase();

  if (role === "EMPLOYEE") {
    return <EmployeeDashboard />;
  }

  return <Dashboard />;
}

// ==========================================
// PUBLIC-ONLY ROUTE
// ==========================================

function PublicOnlyRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = sessionStorage.getItem("accessToken");
  const sessionType = sessionStorage.getItem("sessionType");

  if (token && sessionType === "TENANT") {
    return <Navigate to="/dashboard" replace />;
  }

  if (token && sessionType === "PLATFORM") {
    return <Navigate to="/platform/dashboard" replace />;
  }

  return <>{children}</>;
}

// ==========================================
// APP
// ==========================================

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC WEBSITE */}

        <Route
          path="/"
          element={<LandingPage />}
        />

        {/* AUTHENTICATION */}

        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <Login />
            </PublicOnlyRoute>
          }
        />

        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <Register />
            </PublicOnlyRoute>
          }
        />

        <Route
          path="/accept-invitation"
          element={<AcceptInvitation />}
        />

        {/* TENANT DASHBOARD */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <RoleBasedDashboard />
            </ProtectedRoute>
          }
        />

        {/* COMPANY PROFILE - ADMIN ONLY */}

        <Route
          path="/company-profile"
          element={
            <ProtectedRoute>
              <AdminProtectedRoute>
                <CompanyProfile />
              </AdminProtectedRoute>
            </ProtectedRoute>
          }
        />

        {/* PLATFORM DASHBOARD */}

        <Route
          path="/platform/dashboard"
          element={
            <PlatformProtectedRoute>
              <PlatformDashboard />
            </PlatformProtectedRoute>
          }
        />

        {/* ORGANIZATION */}

        <Route
          path="/employees"
          element={
            <ProtectedRoute>
              <Employees />
            </ProtectedRoute>
          }
        />

        <Route
          path="/departments"
          element={
            <ProtectedRoute>
              <Departments />
            </ProtectedRoute>
          }
        />

        <Route
          path="/designations"
          element={
            <ProtectedRoute>
              <Designations />
            </ProtectedRoute>
          }
        />

        {/* ATTENDANCE */}

        <Route
          path="/attendance"
          element={
            <ProtectedRoute>
              <Attendance />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee/attendance"
          element={
            <ProtectedRoute>
              <EmployeeAttendance />
            </ProtectedRoute>
          }
        />

        {/* PAYROLL */}

        <Route
          path="/payroll"
          element={
            <ProtectedRoute>
              <Payroll />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payroll/salary-structures"
          element={
            <ProtectedRoute>
              <SalaryStructures />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payroll/generate"
          element={
            <ProtectedRoute>
              <GeneratePayroll />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payroll/processing"
          element={
            <ProtectedRoute>
              <PayrollProcessing />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payroll/payslips"
          element={
            <ProtectedRoute>
              <Payslips />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee/payslips"
          element={
            <ProtectedRoute>
              <EmployeePayslips />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee/profile"
          element={
            <ProtectedRoute>
              <EmployeeProfile />
            </ProtectedRoute>
          }
        />

        {/* LEAVE MANAGEMENT */}

        <Route
          path="/leaves"
          element={
            <ProtectedRoute>
              <LeaveDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/leaves"
          element={
            <ProtectedRoute>
              <HRLeaveManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/leave-setup"
          element={
            <ProtectedRoute>
              <HRLeaveSetup />
            </ProtectedRoute>
          }
        />

        {/* RECRUITMENT */}

        <Route
          path="/hr/recruitment"
          element={
            <ProtectedRoute>
              <RecruitmentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/recruitment/candidates"
          element={
            <ProtectedRoute>
              <CandidateManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/recruitment/applications"
          element={
            <ProtectedRoute>
              <ApplicationManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/recruitment/interviews"
          element={
            <ProtectedRoute>
              <InterviewManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/rag/documents"
          element={
            <ProtectedRoute>
              <RAGDocuments />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr/recruitment/offers"
          element={
            <ProtectedRoute>
              <OfferManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payroll/account-mapping"
          element={
            <ProtectedRoute>
              <PayrollAccountMappingPage />
            </ProtectedRoute>
          }
        />

        {/* FINANCE WORKSPACE */}

        <Route
          path="/finance"
          element={
            <ProtectedRoute>
              <FinanceLayout />
            </ProtectedRoute>
          }
        >
          <Route path="payments" element={<FinancePayments />} />
          <Route path="fiscal-years" element={<FinanceFiscalYears />} />
          <Route path="journals" element={<FinanceJournals />} />
          <Route index element={<FinanceDashboard />} />
          <Route path="accounts" element={<FinanceAccounts />} />
          <Route
            path="payment-mapping"
            element={<FinancePaymentMapping />}
          />
          <Route
            path="reports/trial-balance"
            element={<FinanceTrialBalance />}
          />
        </Route>
        {/* Journal Entries route will be added next */}

        {/* FALLBACK */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter >
  );
}

export default App;
