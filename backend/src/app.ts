
import express from "express";
import cors from "cors";
import helmet from "helmet";

// Platform routes
import tenantRoutes from "./modules/platform/tenant/tenant.routes.js";
import platformUserRoutes from "./modules/platform/user/user.routes.js";

// Authentication routes
import authRoutes from "./modules/auth/auth.routes.js";
import invitationRoutes from "./modules/auth/invitation/invitation.routes.js";

// Organization routes
import departmentRoutes from "./modules/organization/department/department.routes.js";
import branchRoutes from "./modules/organization/branch/branch.routes.js";
import designationRoutes from "./modules/organization/designation/designation.routes.js";
import employeeRoutes from "./modules/organization/employee/employee.routes.js";
import employeeDocumentRoutes from "./modules/organization/employee-document/employee-document.routes.js";
import payrollRoutes from "./modules/payroll/payroll.routes.js";
import leaveRoutes from "./modules/leave/leave.routes.js";
import recruitmentRoutes from "./modules/recruitment/recruitment.routes.js";
import tenantAccessControlRoutes from "./modules/access/tenant-access-control.routes.js";
import financeRoutes from "./modules/finance/finance.routes.js";

// Other module routes
import lookupRoutes from "./modules/lookup/lookup.routes.js";
import attendanceRoutes from "./modules/attendance/attendance.routes.js";
import accessControlRoutes from "./modules/platform/access-control/access-control.routes.js";
import ragRoutes from "./modules/rag/rag.routes.js";

// Global error handler
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

// ================================
// 1. SECURITY MIDDLEWARE
// ================================

app.use(helmet());

// ================================
// 2. CORS CONFIGURATION
// ================================

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true
  })
);

// ================================
// 3. BODY PARSER
// ================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ================================
// 4. HEALTH CHECK API
// ================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to NEXORA ERP API",
    version: "1.0.0",
    status: "Running"
  });
});

// ================================
// 5. PLATFORM ROUTES
// ================================

app.use("/api/platform/tenants", tenantRoutes);
app.use("/api/platform/users", platformUserRoutes);
app.use("/api/platform/access-control", accessControlRoutes);
app.use("/api/platform/tenants", tenantRoutes);

// ================================
// 6. AUTHENTICATION ROUTES
// ================================

app.use("/api/auth", authRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/access-control", tenantAccessControlRoutes);
// ================================
// 7. ORGANIZATION ROUTES
// ================================

app.use("/api/departments", departmentRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/designations", designationRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/employee-documents", employeeDocumentRoutes);

// ================================
// 8. OTHER MODULE ROUTES
// ================================
app.use("/api/v1/rag", ragRoutes);
app.use("/api/lookups", lookupRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/recruitment", recruitmentRoutes);
app.use("/api/platform/access-control", accessControlRoutes);


app.use("/api/finance", financeRoutes);
// ================================
// 9. GLOBAL ERROR HANDLER
// ================================

app.use(errorHandler);

// ================================
// 10. EXPORT APP
// ================================

export default app;
