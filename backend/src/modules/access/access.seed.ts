
import { prisma } from "../../config/prisma.js";

// ==========================================
// MODULE CATALOGUE
// ==========================================

const moduleDefinitions = [
  {
    code: "HR",
    name: "Human Resources",
    description:
      "Employee management, organization, attendance, leave and HR operations",
    status: "ACTIVE" as const,
    sortOrder: 1
  },
  {
    code: "PAYROLL",
    name: "Payroll",
    description: "Salary structures, payroll processing and payslips",
    status: "ACTIVE" as const,
    sortOrder: 2
  },
  {
    code: "FINANCE",
    name: "Finance",
    description:
      "Financial records, accounting and financial management",
    status: "COMING_SOON" as const,
    sortOrder: 3
  },
  {
    code: "SALES",
    name: "Sales",
    description:
      "Sales operations, customers and sales management",
    status: "COMING_SOON" as const,
    sortOrder: 4
  },
  {
    code: "INVENTORY",
    name: "Inventory",
    description: "Stock, warehouse and inventory management",
    status: "COMING_SOON" as const,
    sortOrder: 5
  },
  {
    code: "PROCUREMENT",
    name: "Procurement",
    description:
      "Purchasing, suppliers and procurement management",
    status: "COMING_SOON" as const,
    sortOrder: 6
  },
  {
    code: "MANUFACTURING",
    name: "Manufacturing",
    description:
      "Production planning and manufacturing operations",
    status: "COMING_SOON" as const,
    sortOrder: 7
  },
  {
    code: "PROJECTS",
    name: "Project Management",
    description: "Project planning, tasks and project tracking",
    status: "COMING_SOON" as const,
    sortOrder: 8
  },
  {
    code: "SERVICE",
    name: "Service Management",
    description:
      "Service operations and service delivery management",
    status: "COMING_SOON" as const,
    sortOrder: 9
  },
  {
    code: "RAG",
    name: "AI Knowledge Assistant",
    description:
      "Tenant-scoped document ingestion and AI knowledge retrieval",
    status: "ACTIVE" as const,
    sortOrder: 10
  }
];

// ==========================================
// PERMISSION DEFINITIONS
// ==========================================

const permissionDefinitions = [
  // ==========================================
  // EMPLOYEE
  // ==========================================

  {
    code: "EMPLOYEE:CREATE",
    name: "Create Employee",
    module: "EMPLOYEE"
  },
  {
    code: "EMPLOYEE:READ",
    name: "View Employees",
    module: "EMPLOYEE"
  },
  {
    code: "EMPLOYEE:UPDATE",
    name: "Update Employee",
    module: "EMPLOYEE"
  },
  {
    code: "EMPLOYEE:DELETE",
    name: "Deactivate Employee",
    module: "EMPLOYEE"
  },

  // ==========================================
  // DEPARTMENT
  // ==========================================

  {
    code: "DEPARTMENT:CREATE",
    name: "Create Department",
    module: "DEPARTMENT"
  },
  {
    code: "DEPARTMENT:READ",
    name: "View Departments",
    module: "DEPARTMENT"
  },
  {
    code: "DEPARTMENT:UPDATE",
    name: "Update Department",
    module: "DEPARTMENT"
  },
  {
    code: "DEPARTMENT:DELETE",
    name: "Deactivate Department",
    module: "DEPARTMENT"
  },

  // ==========================================
  // BRANCH
  // ==========================================

  {
    code: "BRANCH:CREATE",
    name: "Create Branch",
    module: "BRANCH"
  },
  {
    code: "BRANCH:READ",
    name: "View Branches",
    module: "BRANCH"
  },
  {
    code: "BRANCH:UPDATE",
    name: "Update Branch",
    module: "BRANCH"
  },
  {
    code: "BRANCH:DELETE",
    name: "Deactivate Branch",
    module: "BRANCH"
  },

  // ==========================================
  // DESIGNATION
  // ==========================================

  {
    code: "DESIGNATION:CREATE",
    name: "Create Designation",
    module: "DESIGNATION"
  },
  {
    code: "DESIGNATION:READ",
    name: "View Designations",
    module: "DESIGNATION"
  },
  {
    code: "DESIGNATION:UPDATE",
    name: "Update Designation",
    module: "DESIGNATION"
  },
  {
    code: "DESIGNATION:DELETE",
    name: "Deactivate Designation",
    module: "DESIGNATION"
  },

  // ==========================================
  // ATTENDANCE
  // ==========================================

  {
    code: "ATTENDANCE:CREATE",
    name: "Record Attendance",
    module: "ATTENDANCE"
  },
  {
    code: "ATTENDANCE:READ",
    name: "View Attendance",
    module: "ATTENDANCE"
  },
  {
    code: "ATTENDANCE:UPDATE",
    name: "Update Attendance",
    module: "ATTENDANCE"
  },

  // ==========================================
  // PAYROLL
  // ==========================================

  {
    code: "PAYROLL:CREATE",
    name: "Create Payroll",
    module: "PAYROLL"
  },
  {
    code: "PAYROLL:READ",
    name: "View Payroll",
    module: "PAYROLL"
  },
  {
    code: "PAYROLL:UPDATE",
    name: "Update Payroll",
    module: "PAYROLL"
  },

  // ==========================================
  // FINANCE
  // ==========================================

  // General Finance permissions
  {
    code: "FINANCE:CREATE",
    name: "Create Financial Record",
    module: "FINANCE"
  },
  {
    code: "FINANCE:READ",
    name: "View Financial Records",
    module: "FINANCE"
  },
  {
    code: "FINANCE:UPDATE",
    name: "Update Financial Records",
    module: "FINANCE"
  },

  // Finance Dashboard
  {
    code: "FINANCE:DASHBOARD:READ",
    name: "View Finance Dashboard",
    module: "FINANCE"
  },

  // Chart of Accounts
  {
    code: "FINANCE:ACCOUNT:READ",
    name: "View Chart of Accounts",
    module: "FINANCE"
  },
  {
    code: "FINANCE:ACCOUNT:CREATE",
    name: "Create Accounts",
    module: "FINANCE"
  },
  {
    code: "FINANCE:ACCOUNT:UPDATE",
    name: "Update Accounts",
    module: "FINANCE"
  },

  // Journal Entries
  {
    code: "FINANCE:JOURNAL:READ",
    name: "View Journal Entries",
    module: "FINANCE"
  },
  {
    code: "FINANCE:JOURNAL:CREATE",
    name: "Create Journal Entries",
    module: "FINANCE"
  },

  // Payments
  {
    code: "FINANCE:PAYMENT:READ",
    name: "View Payments",
    module: "FINANCE"
  },
  {
    code: "FINANCE:PAYMENT:CREATE",
    name: "Record Payments",
    module: "FINANCE"
  },

  // Financial Reports
  {
    code: "FINANCE:REPORT:READ",
    name: "View Financial Reports",
    module: "FINANCE"
  },

  // Finance Settings
  {
    code: "FINANCE:SETTINGS:READ",
    name: "View Finance Settings",
    module: "FINANCE"
  },
  {
    code: "FINANCE:SETTINGS:UPDATE",
    name: "Update Finance Settings",
    module: "FINANCE"
  },

  // Fiscal Year Management
  {
    code: "FINANCE:FISCAL_YEAR:READ",
    name: "View Fiscal Years",
    module: "FINANCE"
  },
  {
    code: "FINANCE:FISCAL_YEAR:CREATE",
    name: "Create Fiscal Years",
    module: "FINANCE"
  },
  {
    code: "FINANCE:FISCAL_YEAR:UPDATE",
    name: "Manage Fiscal Year Status",
    module: "FINANCE"
  },

  // Journal Entries
  {
    code: "FINANCE:JOURNAL:UPDATE",
    name: "Update Draft Journal Entries",
    module: "FINANCE"
  },
  {
    code: "FINANCE:JOURNAL:POST",
    name: "Post Journal Entries",
    module: "FINANCE"
  },
  {
    code: "FINANCE:JOURNAL:REVERSE",
    name: "Reverse Posted Journal Entries",
    module: "FINANCE"
  },

  // Tax Configuration
  {
    code: "FINANCE:TAX:READ",
    name: "View Tax Configuration",
    module: "FINANCE"
  },
  {
    code: "FINANCE:TAX:CREATE",
    name: "Create Tax Codes",
    module: "FINANCE"
  },
  {
    code: "FINANCE:TAX:UPDATE",
    name: "Update Tax Configuration",
    module: "FINANCE"
  },

  // Payment Management
  {
    code: "FINANCE:PAYMENT:UPDATE",
    name: "Complete, Cancel or Fail Payments",
    module: "FINANCE"
  },


  // ==========================================
  // SALES
  // ==========================================

  // General Sales permissions
  {
    code: "SALES:CREATE",
    name: "Create Sales Record",
    module: "SALES"
  },
  {
    code: "SALES:READ",
    name: "View Sales Records",
    module: "SALES"
  },
  {
    code: "SALES:UPDATE",
    name: "Update Sales Records",
    module: "SALES"
  },

  // Sales Dashboard
  {
    code: "SALES:DASHBOARD:READ",
    name: "View Sales Dashboard",
    module: "SALES"
  },

  // Leads
  {
    code: "SALES:LEAD:READ",
    name: "View Leads",
    module: "SALES"
  },
  {
    code: "SALES:LEAD:CREATE",
    name: "Create Leads",
    module: "SALES"
  },
  {
    code: "SALES:LEAD:UPDATE",
    name: "Update Leads",
    module: "SALES"
  },

  // Customers
  {
    code: "SALES:CUSTOMER:READ",
    name: "View Customers",
    module: "SALES"
  },
  {
    code: "SALES:CUSTOMER:CREATE",
    name: "Create Customers",
    module: "SALES"
  },
  {
    code: "SALES:CUSTOMER:UPDATE",
    name: "Update Customers",
    module: "SALES"
  },

  // Sales Orders
  {
    code: "SALES:ORDER:READ",
    name: "View Sales Orders",
    module: "SALES"
  },
  {
    code: "SALES:ORDER:CREATE",
    name: "Create Sales Orders",
    module: "SALES"
  },

  // Sales Invoices
  {
    code: "SALES:INVOICE:READ",
    name: "View Sales Invoices",
    module: "SALES"
  },
  {
    code: "SALES:INVOICE:CREATE",
    name: "Create Sales Invoices",
    module: "SALES"
  },

  // ==========================================
  // RAG / AI KNOWLEDGE ASSISTANT
  // ==========================================

  {
    code: "RAG:QUERY",
    name: "Use AI Knowledge Assistant",
    module: "RAG"
  },

  // ==========================================
  // LEAVE MANAGEMENT
  // ==========================================

  {
    code: "LEAVE_TYPE:CREATE",
    name: "Create Leave Type",
    module: "LEAVE"
  },
  {
    code: "LEAVE_TYPE:READ",
    name: "View Leave Types",
    module: "LEAVE"
  },
  {
    code: "LEAVE_TYPE:UPDATE",
    name: "Update Leave Type",
    module: "LEAVE"
  },
  {
    code: "LEAVE_BALANCE:CREATE",
    name: "Allocate Leave Balance",
    module: "LEAVE"
  },
  {
    code: "LEAVE:READ",
    name: "View Leave Requests",
    module: "LEAVE"
  },
  {
    code: "LEAVE:APPROVE",
    name: "Approve or Reject Leave",
    module: "LEAVE"
  },

  // ==========================================
  // EMPLOYEE SELF-SERVICE
  // ==========================================

  {
    code: "PROFILE:READ_OWN",
    name: "View Own Profile",
    module: "PROFILE"
  },
  {
    code: "PROFILE:UPDATE_OWN",
    name: "Update Own Profile",
    module: "PROFILE"
  },

  // ==========================================
  // COMPANY ROLE PERMISSION MANAGEMENT
  // ==========================================

  {
    code: "ROLE:PERMISSION:READ",
    name: "View Company Role Permissions",
    module: "ROLE"
  },
  {
    code: "ROLE:PERMISSION:UPDATE",
    name: "Manage Company Role Permissions",
    module: "ROLE"
  },

  // ==========================================
  // PLATFORM: COMPANY MANAGEMENT
  // ==========================================

  {
    code: "PLATFORM:TENANT:CREATE",
    name: "Create Tenant",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:TENANT:READ",
    name: "View Tenants",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:TENANT:UPDATE",
    name: "Update Tenant",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:TENANT:SUSPEND",
    name: "Suspend or Activate Tenant",
    module: "PLATFORM"
  },

  // ==========================================
  // PLATFORM: USER MANAGEMENT
  // ==========================================

  {
    code: "PLATFORM:USER:READ",
    name: "View Platform Users",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:USER:UPDATE",
    name: "Update Platform Users",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:USER:STATUS",
    name: "Activate or Block Platform Users",
    module: "PLATFORM"
  },

  // ==========================================
  // PLATFORM: ACCESS CONTROL
  // ==========================================

  {
    code: "PLATFORM:ROLE:READ",
    name: "View Platform Roles",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:ROLE:UPDATE",
    name: "Manage Platform Roles",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:PERMISSION:READ",
    name: "View Platform Permissions",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:PERMISSION:UPDATE",
    name: "Manage Platform Permissions",
    module: "PLATFORM"
  },

  // ==========================================
  // PLATFORM: SUBSCRIPTION PLANS
  // ==========================================

  {
    code: "PLATFORM:PLAN:CREATE",
    name: "Create Subscription Plan",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:PLAN:READ",
    name: "View Subscription Plans",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:PLAN:UPDATE",
    name: "Update Subscription Plans",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:PLAN:DELETE",
    name: "Deactivate Subscription Plans",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:SUBSCRIPTION:READ",
    name: "View Tenant Subscriptions",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:SUBSCRIPTION:UPDATE",
    name: "Manage Tenant Subscriptions",
    module: "PLATFORM"
  },

  // ==========================================
  // PLATFORM: AUDIT LOGS
  // ==========================================

  {
    code: "PLATFORM:AUDIT:READ",
    name: "View Platform Audit Logs",
    module: "PLATFORM"
  },

  // ==========================================
  // PLATFORM: MONITORING
  // ==========================================

  {
    code: "PLATFORM:MONITORING:READ",
    name: "View Platform Monitoring",
    module: "PLATFORM"
  },

  // ==========================================
  // PLATFORM: SETTINGS
  // ==========================================

  {
    code: "PLATFORM:SETTINGS:READ",
    name: "View Platform Settings",
    module: "PLATFORM"
  },
  {
    code: "PLATFORM:SETTINGS:UPDATE",
    name: "Update Platform Settings",
    module: "PLATFORM"
  }
];

// ==========================================
// TENANT ROLE DEFINITIONS
// ==========================================

const roleDefinitions = [
  {
    code: "ADMIN",
    name: "Administrator",
    description: "Full access to company modules",
    permissions: permissionDefinitions
      .filter((permission) => permission.module !== "PLATFORM")
      .map((permission) => permission.code)
  },
  {
    code: "HR_MANAGER",
    name: "HR Manager",
    description:
      "Manages employees, organization, and leave operations",
    permissions: [
      "EMPLOYEE:CREATE",
      "EMPLOYEE:READ",
      "EMPLOYEE:UPDATE",
      "EMPLOYEE:DELETE",
      "DEPARTMENT:READ",
      "BRANCH:READ",
      "DESIGNATION:CREATE",
      "DESIGNATION:READ",
      "DESIGNATION:UPDATE",
      "DESIGNATION:DELETE",
      "ATTENDANCE:CREATE",
      "ATTENDANCE:READ",
      "ATTENDANCE:UPDATE",
      "PROFILE:READ_OWN",
      "LEAVE_TYPE:CREATE",
      "LEAVE_TYPE:READ",
      "LEAVE_TYPE:UPDATE",
      "LEAVE_BALANCE:CREATE",
      "LEAVE:READ",
      "LEAVE:APPROVE"
    ]
  },
  {
    code: "ACCOUNTANT",
    name: "Accountant",
    description:
      "Manages finance, accounting and payroll operations",
    permissions: [
      "PAYROLL:CREATE",
      "PAYROLL:READ",
      "PAYROLL:UPDATE",

      "FINANCE:CREATE",
      "FINANCE:READ",
      "FINANCE:UPDATE",
      "FINANCE:DASHBOARD:READ",
      "FINANCE:ACCOUNT:READ",
      "FINANCE:ACCOUNT:CREATE",
      "FINANCE:ACCOUNT:UPDATE",
      "FINANCE:JOURNAL:READ",
      "FINANCE:JOURNAL:CREATE",
      "FINANCE:JOURNAL:POST",
      "FINANCE:JOURNAL:REVERSE",
      "FINANCE:PAYMENT:READ",
      "FINANCE:PAYMENT:CREATE",
      "FINANCE:REPORT:READ",
      "FINANCE:SETTINGS:READ",
      "FINANCE:READ",
      "FINANCE:CREATE",
      "FINANCE:UPDATE",

      "FINANCE:FISCAL_YEAR:READ",
      "FINANCE:FISCAL_YEAR:CREATE",
      "FINANCE:FISCAL_YEAR:UPDATE",

      "FINANCE:JOURNAL:UPDATE",

      "FINANCE:TAX:READ",
      "FINANCE:TAX:CREATE",
      "FINANCE:TAX:UPDATE",

      "FINANCE:PAYMENT:UPDATE",


      "PROFILE:READ_OWN"
    ]
  },
  {
    code: "SALES_MANAGER",
    name: "Sales Manager",
    description:
      "Manages sales, leads, customers, orders and invoices",
    permissions: [
      "SALES:CREATE",
      "SALES:READ",
      "SALES:UPDATE",
      "SALES:DASHBOARD:READ",

      "SALES:LEAD:READ",
      "SALES:LEAD:CREATE",
      "SALES:LEAD:UPDATE",

      "SALES:CUSTOMER:READ",
      "SALES:CUSTOMER:CREATE",
      "SALES:CUSTOMER:UPDATE",

      "SALES:ORDER:READ",
      "SALES:ORDER:CREATE",

      "SALES:INVOICE:READ",
      "SALES:INVOICE:CREATE",

      "PROFILE:READ_OWN"
    ]
  },
  {
    code: "EMPLOYEE",
    name: "Employee",
    description: "Basic employee self-service access",
    permissions: [
      "PROFILE:READ_OWN",
      "PROFILE:UPDATE_OWN",
      "ATTENDANCE:CREATE"
    ]
  }
];

// ==========================================
// PLATFORM ROLE DEFINITIONS
// ==========================================

const platformRoleDefinitions = [
  {
    code: "SUPER_ADMIN",
    name: "Super Administrator",
    description:
      "Full access to NEXORA platform administration",
    permissions: permissionDefinitions
      .filter((permission) => permission.module === "PLATFORM")
      .map((permission) => permission.code)
  }
];

// ==========================================
// SEED ACCESS CONTROL
// ==========================================


export const seedAccessControl = async (): Promise<void> => {
  console.log("Starting NEXORA access-control seeding...");

  await prisma.$transaction(async (tx) => {
    // 1. Create or update the module catalogue.
    for (const definition of moduleDefinitions) {
      await tx.module.upsert({
        where: {
          code: definition.code
        },
        update: {
          name: definition.name,
          description: definition.description,
          sortOrder: definition.sortOrder
        },
        create: definition
      });
    }

    // 2. Create or update permissions.
    for (const definition of permissionDefinitions) {
      await tx.permission.upsert({
        where: {
          code: definition.code
        },
        update: {
          name: definition.name,
          module: definition.module
        },
        create: definition
      });
    }

    // 3. Synchronize role permissions safely.
    const syncRolePermissions = async (definition: {
      code: string;
      name: string;
      description: string;
      permissions: string[];
    }) => {
      // Remove duplicate permission codes.
      const permissionCodes = [
        ...new Set(definition.permissions)
      ];

      // Create or update the role without nested permissions.
      const role = await tx.role.upsert({
        where: {
          code: definition.code
        },
        update: {
          name: definition.name,
          description: definition.description,
          isSystemRole: true
        },
        create: {
          code: definition.code,
          name: definition.name,
          description: definition.description,
          isSystemRole: true
        }
      });

      // Find the corresponding permission records.
      const permissions = await tx.permission.findMany({
        where: {
          code: {
            in: permissionCodes
          }
        },
        select: {
          id: true,
          code: true
        }
      });

      // Make sure every requested permission exists.
      const foundCodes = new Set(
        permissions.map((permission) => permission.code)
      );

      const missingPermissions = permissionCodes.filter(
        (code) => !foundCodes.has(code)
      );

      if (missingPermissions.length > 0) {
        throw new Error(
          `Missing permissions for role ${definition.code}: ${missingPermissions.join(", ")
          }`
        );
      }

      // Remove existing role-permission assignments.
      await tx.rolePermission.deleteMany({
        where: {
          roleId: role.id
        }
      });

      // Recreate the assignments without duplicates.
      if (permissions.length > 0) {
        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            roleId: role.id,
            permissionId: permission.id
          })),
          skipDuplicates: true
        });
      }
    };

    // 4. Synchronize tenant roles.
    for (const definition of roleDefinitions) {
      await syncRolePermissions(definition);
    }

    // 5. Synchronize the SUPER_ADMIN role.
    for (const definition of platformRoleDefinitions) {
      await syncRolePermissions(definition);
    }
  });

  console.log(
    "NEXORA module catalogue and access control seeded successfully."
  );
};

