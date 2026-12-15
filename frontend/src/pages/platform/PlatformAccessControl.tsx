import { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Lock,
  RefreshCw,
  KeyRound,
  Users,
  Building2,
  Save,
  CheckCircle2,
  Power,
  PowerOff
} from "lucide-react";
import api from "../../services/api";
import "./PlatformAccessControl.css";

interface PlatformPermission {
  id: string;
  code: string;
  name: string;
  module: string;
  description?: string | null;
}

interface PlatformRole {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystemRole: boolean;
  _count?: {
    permissions?: number;
    platformUsers?: number;
  };
}

interface RoleDetails extends PlatformRole {
  permissions: PlatformPermission[];
}

interface TenantModule {
  isEnabled: boolean;
  module: {
    code: string;
    name: string;
    status: string;
  };
}

interface Tenant {
  id: string;
  name: string;
  slug?: string;
  status?: string;
  tenantModules: TenantModule[];
}

interface PlatformModule {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  status: string;
  sortOrder: number;
}

interface CompanyRole {
  id?: string;
  code: string;
  name: string;
  description?: string | null;
  isSystemRole?: boolean;
}

const getErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || fallback;

// Extract permission records from different API response structures.
const extractPermissions = (
  data: any,
  preferredKey?: string
): PlatformPermission[] => {
  if (Array.isArray(data)) {
    return data
      .map((item: any) => item?.permission || item)
      .filter((item: any) => item?.id && item?.code);
  }

  if (!data || typeof data !== "object") {
    return [];
  }

  if (preferredKey && Array.isArray(data[preferredKey])) {
    return data[preferredKey]
      .map((item: any) => item?.permission || item)
      .filter((item: any) => item?.id && item?.code);
  }

  const source =
    data.permissions ??
    data.allowedPermissions ??
    data.assignedPermissions ??
    data.data ??
    [];

  if (!Array.isArray(source)) {
    return [];
  }

  return source
    .map((item: any) => item?.permission || item)
    .filter((item: any) => item?.id && item?.code);
};

function PlatformAccessControl() {
  // PLATFORM ACCESS CONTROL STATE
  const [roles, setRoles] = useState<PlatformRole[]>([]);
  const [permissions, setPermissions] = useState<PlatformPermission[]>([]);
  const [selectedRole, setSelectedRole] =
    useState<RoleDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");

  // COMPANY ACCESS CONTROL STATE
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [companyRoles, setCompanyRoles] = useState<CompanyRole[]>([]);

  const [
    availableTenantPermissions,
    setAvailableTenantPermissions
  ] = useState<PlatformPermission[]>([]);

  const [selectedTenantId, setSelectedTenantId] = useState("");

  // COMPANY MODULE MANAGEMENT STATE
  const [moduleCatalogue, setModuleCatalogue] =
    useState<PlatformModule[]>([]);

  const [updatingModule, setUpdatingModule] =
    useState<string | null>(null);

  const [loadingModules, setLoadingModules] = useState(false);

  // Keep ALL saved permission IDs, including permissions not currently displayed.
  const [allowedPermissionIds, setAllowedPermissionIds] =
    useState<string[]>([]);

  const [savedAllowedPermissionIds, setSavedAllowedPermissionIds] =
    useState<string[]>([]);

  const [selectedCompanyRole, setSelectedCompanyRole] =
    useState("ADMIN");

  const [companyRolePermissionIds, setCompanyRolePermissionIds] =
    useState<string[]>([]);

  const [
    savedCompanyRolePermissionIds,
    setSavedCompanyRolePermissionIds
  ] = useState<string[]>([]);

  const [companyLoading, setCompanyLoading] = useState(false);
  const [companyRoleLoading, setCompanyRoleLoading] = useState(false);

  const [savingCompanyPermissions, setSavingCompanyPermissions] =
    useState(false);

  const [savingRolePermissions, setSavingRolePermissions] =
    useState(false);

  const [companyError, setCompanyError] = useState("");
  const [companySuccess, setCompanySuccess] = useState("");

  // SELECTED COMPANY
  const selectedTenant = useMemo(
    () => tenants.find(tenant => tenant.id === selectedTenantId),
    [tenants, selectedTenantId]
  );

  // COMPANY MODULE STATUS
  const getCompanyModuleStatus = (moduleCode: string) => {
    return (
      selectedTenant?.tenantModules?.find(
        item => item.module.code === moduleCode
      )?.isEnabled ?? false
    );
  };

  // ALL AVAILABLE COMPANY PERMISSIONS.
  const visibleTenantPermissions = useMemo(() => {
    return availableTenantPermissions;
  }, [availableTenantPermissions]);

  // PLATFORM PERMISSION GROUPS
  const groupedPermissions = useMemo(() => {
    return permissions.reduce<Record<string, PlatformPermission[]>>(
      (groups, permission) => {
        if (!groups[permission.module]) {
          groups[permission.module] = [];
        }

        groups[permission.module].push(permission);

        return groups;
      },
      {}
    );
  }, [permissions]);

  // COMPANY PERMISSION GROUPS
  const groupedTenantPermissions = useMemo(() => {
    return visibleTenantPermissions.reduce<
      Record<string, PlatformPermission[]>
    >((groups, permission) => {
      if (!groups[permission.module]) {
        groups[permission.module] = [];
      }

      groups[permission.module].push(permission);

      return groups;
    }, {});
  }, [visibleTenantPermissions]);

  // PLATFORM ROLE ASSIGNMENTS
  const assignedPermissionIds = useMemo(
    () =>
      new Set(
        selectedRole?.permissions.map(item => item.id) || []
      ),
    [selectedRole]
  );

  // COMPANY APPROVED PERMISSIONS
  const allowedPermissionSet = useMemo(
    () => new Set(allowedPermissionIds),
    [allowedPermissionIds]
  );

  // ONLY DISPLAY APPROVED PERMISSIONS FOR COMPANY ROLE ASSIGNMENT.
  const allowedCompanyPermissions = useMemo(
    () =>
      visibleTenantPermissions.filter(permission =>
        allowedPermissionSet.has(permission.id)
      ),
    [visibleTenantPermissions, allowedPermissionSet]
  );

  // COUNT APPROVED PERMISSIONS.
  const visibleAllowedPermissionCount = useMemo(
    () => allowedCompanyPermissions.length,
    [allowedCompanyPermissions]
  );

  // GROUP APPROVED COMPANY PERMISSIONS.
  const groupedAllowedCompanyPermissions = useMemo(() => {
    return allowedCompanyPermissions.reduce<
      Record<string, PlatformPermission[]>
    >((groups, permission) => {
      if (!groups[permission.module]) {
        groups[permission.module] = [];
      }

      groups[permission.module].push(permission);

      return groups;
    }, {});
  }, [allowedCompanyPermissions]);

  // CHECK UNSAVED COMPANY ROLE CHANGES.
  const companyRoleHasChanges = useMemo(() => {
    const current = [...companyRolePermissionIds].sort().join(",");
    const saved = [...savedCompanyRolePermissionIds].sort().join(",");

    return current !== saved;
  }, [
    companyRolePermissionIds,
    savedCompanyRolePermissionIds
  ]);

  // CHECK UNSAVED COMPANY ALLOWLIST CHANGES.
  const companyPermissionsHaveChanges = useMemo(() => {
    const current = [...allowedPermissionIds].sort().join(",");
    const saved = [...savedAllowedPermissionIds].sort().join(",");

    return current !== saved;
  }, [
    allowedPermissionIds,
    savedAllowedPermissionIds
  ]);

  // LOAD PLATFORM ROLE DETAILS.
  const fetchRoleDetails = async (roleId: string) => {
    try {
      setDetailsLoading(true);
      setError("");

      const response = await api.get(
        `/platform/access-control/roles/${roleId}/permissions`
      );

      setSelectedRole(response.data.data);
    } catch (err) {
      console.error("Failed to load platform role details:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to load platform role permissions."
        )
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // LOAD PLATFORM AND COMPANY ACCESS CONTROL DATA.
  const fetchAccessControl = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        rolesResponse,
        permissionsResponse,
        tenantsResponse,
        tenantPermissionsResponse,
        companyRolesResponse,
        modulesResponse
      ] = await Promise.all([
        api.get("/platform/access-control/roles"),
        api.get("/platform/access-control/permissions"),
        api.get("/platform/tenants"),
        api.get("/platform/access-control/tenant-permissions"),
        api.get("/platform/access-control/company-roles"),
        api.get("/platform/tenants/modules")
      ]);

      const roleData: PlatformRole[] =
        rolesResponse.data.data || [];

      const permissionData: PlatformPermission[] =
        permissionsResponse.data.data || [];

      const tenantData: Tenant[] =
        tenantsResponse.data.data || [];

      const companyRoleData: CompanyRole[] =
        companyRolesResponse.data.data || [];

      const moduleData: PlatformModule[] =
        modulesResponse.data.data || [];

      const tenantPermissionData = extractPermissions(
        tenantPermissionsResponse.data.data
      );

      setRoles(roleData);
      setCompanyRoles(companyRoleData);
      setPermissions(permissionData);
      setTenants(tenantData);
      setModuleCatalogue(moduleData);
      setAvailableTenantPermissions(tenantPermissionData);

      console.log(
        "Available company permissions:",
        tenantPermissionData
      );

      console.log(
        "Company module data:",
        tenantData
      );

      console.log(
        "Global module catalogue:",
        moduleData
      );

      console.log(
        "Available permission modules:",
        [...new Set(tenantPermissionData.map(p => p.module))]
      );

      // Load the first platform role.
      if (roleData.length > 0) {
        await fetchRoleDetails(roleData[0].id);
      } else {
        setSelectedRole(null);
      }

      // Preserve the currently selected company if it still exists.
      setSelectedTenantId(currentId => {
        if (
          currentId &&
          tenantData.some(tenant => tenant.id === currentId)
        ) {
          return currentId;
        }

        return tenantData[0]?.id || "";
      });

    } catch (err) {
      console.error("Failed to load access control:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to load access control data. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD COMPANY APPROVED PERMISSIONS.
  const fetchCompanyPermissions = async (tenantId: string) => {
    if (!tenantId) {
      setAllowedPermissionIds([]);
      setSavedAllowedPermissionIds([]);
      return;
    }

    try {
      setCompanyLoading(true);
      setCompanyError("");
      setCompanySuccess("");

      const response = await api.get(
        `/platform/access-control/tenants/${tenantId}/permissions`
      );

      const allowed = extractPermissions(
        response.data.data,
        "allowedPermissions"
      );

      const ids = allowed.map(permission => permission.id);

      setAllowedPermissionIds(ids);
      setSavedAllowedPermissionIds(ids);
    } catch (err) {
      console.error("Failed to load company permissions:", err);

      setCompanyError(
        getErrorMessage(
          err,
          "Unable to load this company's approved permissions."
        )
      );
    } finally {
      setCompanyLoading(false);
    }
  };

  // LOAD PERMISSIONS ASSIGNED TO A COMPANY ROLE.
  const fetchCompanyRolePermissions = async (
    tenantId: string,
    roleCode: string
  ) => {
    if (!tenantId || !roleCode) {
      setCompanyRolePermissionIds([]);
      setSavedCompanyRolePermissionIds([]);
      return;
    }

    try {
      setCompanyRoleLoading(true);
      setCompanyError("");

      const response = await api.get(
        `/platform/access-control/tenants/${tenantId}/roles/${roleCode}/permissions`
      );

      const roleData = response.data.data;

      const assigned = extractPermissions(
        roleData,
        "assignedPermissions"
      );

      const ids = assigned.map(permission => permission.id);

      setCompanyRolePermissionIds(ids);
      setSavedCompanyRolePermissionIds(ids);
    } catch (err) {
      console.error(
        "Failed to load company role permissions:",
        err
      );

      setCompanyError(
        getErrorMessage(
          err,
          "Unable to load permissions for this company role."
        )
      );

      setCompanyRolePermissionIds([]);
      setSavedCompanyRolePermissionIds([]);
    } finally {
      setCompanyRoleLoading(false);
    }
  };

  // REFRESH COMPANY MODULE DATA.
  const refreshCompanyModules = async () => {
    try {
      setLoadingModules(true);

      const response = await api.get("/platform/tenants");

      const updatedTenants: Tenant[] =
        response.data.data || [];

      setTenants(updatedTenants);
    } catch (err) {
      console.error("Failed to refresh company modules:", err);

      setCompanyError(
        getErrorMessage(
          err,
          "Unable to refresh company module information."
        )
      );
    } finally {
      setLoadingModules(false);
    }
  };

  // UPDATE COMPANY MODULE STATUS.
  const updateCompanyModule = async (
    moduleCode: string,
    isEnabled: boolean
  ) => {
    if (!selectedTenantId) return;

    try {
      setUpdatingModule(moduleCode);
      setCompanyError("");
      setCompanySuccess("");

      await api.patch(
        `/platform/tenants/${selectedTenantId}/modules/${moduleCode}`,
        { isEnabled }
      );

      await refreshCompanyModules();

      setCompanySuccess(
        `${moduleCode} module ${
          isEnabled ? "enabled" : "disabled"
        } successfully.`
      );
    } catch (err) {
      console.error("Failed to update company module:", err);

      setCompanyError(
        getErrorMessage(err, "Unable to update company module.")
      );
    } finally {
      setUpdatingModule(null);
    }
  };

  // INITIAL ACCESS CONTROL LOADING.
  useEffect(() => {
    void fetchAccessControl();
  }, []);

  // KEEP SELECTED COMPANY ROLE VALID.
  useEffect(() => {
    if (companyRoles.length === 0) {
      return;
    }

    const selectedRoleExists = companyRoles.some(
      role => role.code === selectedCompanyRole
    );

    if (!selectedRoleExists) {
      setSelectedCompanyRole(companyRoles[0].code);
    }
  }, [companyRoles, selectedCompanyRole]);

  // LOAD COMPANY PERMISSIONS WHEN COMPANY CHANGES.
  useEffect(() => {
    if (selectedTenantId) {
      void fetchCompanyPermissions(selectedTenantId);
    } else {
      setAllowedPermissionIds([]);
      setSavedAllowedPermissionIds([]);
      setCompanyRolePermissionIds([]);
      setSavedCompanyRolePermissionIds([]);
    }
  }, [selectedTenantId]);

  // LOAD COMPANY ROLE PERMISSIONS WHEN COMPANY OR ROLE CHANGES.
  useEffect(() => {
    if (selectedTenantId && selectedCompanyRole) {
      void fetchCompanyRolePermissions(
        selectedTenantId,
        selectedCompanyRole
      );
    } else {
      setCompanyRolePermissionIds([]);
      setSavedCompanyRolePermissionIds([]);
    }
  }, [selectedTenantId, selectedCompanyRole]);

  // TOGGLE COMPANY APPROVED PERMISSION.
  const toggleAllowedPermission = (permissionId: string) => {
    setAllowedPermissionIds(current =>
      current.includes(permissionId)
        ? current.filter(id => id !== permissionId)
        : [...current, permissionId]
    );
  };

  // TOGGLE COMPANY ROLE PERMISSION.
  const toggleCompanyRolePermission = (permissionId: string) => {
    if (!allowedPermissionSet.has(permissionId)) {
      return;
    }

    setCompanyRolePermissionIds(current =>
      current.includes(permissionId)
        ? current.filter(id => id !== permissionId)
        : [...current, permissionId]
    );
  };

  // SAVE COMPANY APPROVED PERMISSIONS.
  const saveCompanyPermissions = async () => {
    if (!selectedTenantId) {
      return;
    }

    try {
      setSavingCompanyPermissions(true);
      setCompanyError("");
      setCompanySuccess("");

      await api.put(
        `/platform/access-control/tenants/${selectedTenantId}/permissions`,
        {
          permissionIds: allowedPermissionIds
        }
      );

      setSavedAllowedPermissionIds([...allowedPermissionIds]);

      await fetchCompanyRolePermissions(
        selectedTenantId,
        selectedCompanyRole
      );

      setCompanySuccess(
        "Company permissions updated successfully."
      );
    } catch (err) {
      console.error("Failed to update company permissions:", err);

      setCompanyError(
        getErrorMessage(
          err,
          "Unable to update company permissions."
        )
      );
    } finally {
      setSavingCompanyPermissions(false);
    }
  };

  // SAVE COMPANY ROLE PERMISSIONS.
  const saveCompanyRolePermissions = async () => {
    if (!selectedTenantId || !selectedCompanyRole) {
      return;
    }

    try {
      setSavingRolePermissions(true);
      setCompanyError("");
      setCompanySuccess("");

      await api.put(
        `/platform/access-control/tenants/${selectedTenantId}/roles/${selectedCompanyRole}/permissions`,
        {
          permissionIds: companyRolePermissionIds
        }
      );

      await fetchCompanyRolePermissions(
        selectedTenantId,
        selectedCompanyRole
      );

      setCompanySuccess(
        `${selectedCompanyRole} permissions updated successfully.`
      );
    } catch (err) {
      console.error(
        "Failed to update company role permissions:",
        err
      );

      setCompanyError(
        getErrorMessage(
          err,
          "Unable to update company role permissions."
        )
      );
    } finally {
      setSavingRolePermissions(false);
    }
  };

  // REFRESH COMPANY ACCESS CONTROL.
  const refreshCompanyAccessControl = async () => {
    if (!selectedTenantId) {
      return;
    }

    await Promise.all([
      fetchCompanyPermissions(selectedTenantId),
      fetchCompanyRolePermissions(
        selectedTenantId,
        selectedCompanyRole
      ),
      refreshCompanyModules()
    ]);
  };

  if (loading) {
    return (
      <section className="platform-access-card">
        <div className="access-loading">
          <RefreshCw
            size={22}
            className="platform-spinning"
          />
          <p>Loading access control...</p>
        </div>
      </section>
    );
  }

  return (
    <>
      {/* PLATFORM ACCESS CONTROL */}
      <section className="platform-access-card">
        <div className="access-heading">
          <div>
            <span className="access-eyebrow">
              SECURITY MANAGEMENT
            </span>

            <h3>Platform Access Control</h3>

            <p>
              Review platform roles and their assigned permissions.
            </p>
          </div>

          <button
            className="platform-refresh-button"
            onClick={() => void fetchAccessControl()}
            disabled={detailsLoading || companyLoading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="platform-error">
            {error}
          </div>
        )}

        <div className="access-summary-grid">
          <div className="access-summary-card">
            <ShieldCheck size={21} />

            <div>
              <strong>{roles.length}</strong>
              <span>Platform Roles</span>
            </div>
          </div>

          <div className="access-summary-card">
            <KeyRound size={21} />

            <div>
              <strong>{permissions.length}</strong>
              <span>Platform Permissions</span>
            </div>
          </div>

          <div className="access-summary-card">
            <Users size={21} />

            <div>
              <strong>
                {roles.reduce(
                  (total, role) =>
                    total + (role._count?.platformUsers ?? 0),
                  0
                )}
              </strong>

              <span>Assigned Platform Users</span>
            </div>
          </div>
        </div>

        <div className="access-content-grid">
          <div className="access-role-panel">
            <h4>Platform Roles</h4>

            {roles.length === 0 ? (
              <p className="access-empty">
                No platform roles found.
              </p>
            ) : (
              roles.map(role => (
                <button
                  key={role.id}
                  className={`access-role-item ${
                    selectedRole?.id === role.id ? "selected" : ""
                  }`}
                  onClick={() => void fetchRoleDetails(role.id)}
                >
                  <div className="access-role-icon">
                    <ShieldCheck size={19} />
                  </div>

                  <div className="access-role-info">
                    <strong>{role.name}</strong>
                    <span>{role.code}</span>

                    <small>
                      {role._count?.permissions ?? 0} permissions
                    </small>
                  </div>

                  {role.isSystemRole && (
                    <Lock
                      size={15}
                      className="access-lock-icon"
                    />
                  )}
                </button>
              ))
            )}
          </div>

          <div className="access-permission-panel">
            {!selectedRole ? (
              <div className="access-empty">
                Select a role to view its permissions.
              </div>
            ) : (
              <>
                <div className="access-selected-role">
                  <div>
                    <span className="access-eyebrow">
                      SELECTED ROLE
                    </span>

                    <h4>{selectedRole.name}</h4>

                    <p>
                      {selectedRole.description ||
                        "No description available"}
                    </p>
                  </div>

                  <span className="access-readonly-badge">
                    <Lock size={13} />

                    {selectedRole.isSystemRole
                      ? "System Role"
                      : "Read Only"}
                  </span>
                </div>

                {detailsLoading ? (
                  <div className="access-loading">
                    <RefreshCw
                      size={20}
                      className="platform-spinning"
                    />
                    Loading permissions...
                  </div>
                ) : (
                  <div className="access-permission-groups">
                    {Object.entries(groupedPermissions).map(
                      ([module, modulePermissions]) => (
                        <div
                          className="access-permission-group"
                          key={module}
                        >
                          <h5>
                            {module.replace(/_/g, " ")}
                          </h5>

                          <div className="access-permission-list">
                            {modulePermissions.map(permission => {
                              const assigned =
                                assignedPermissionIds.has(
                                  permission.id
                                );

                              return (
                                <div
                                  className="access-permission-item"
                                  key={permission.id}
                                >
                                  <div>
                                    <strong>
                                      {permission.name}
                                    </strong>

                                    <span>
                                      {permission.code}
                                    </span>
                                  </div>

                                  <span
                                    className={
                                      assigned
                                        ? "access-assigned"
                                        : "access-not-assigned"
                                    }
                                  >
                                    {assigned
                                      ? "Assigned"
                                      : "Not assigned"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* COMPANY ACCESS CONTROL */}
      <section className="platform-access-card company-access-card">
        <div className="access-heading">
          <div>
            <span className="access-eyebrow">
              TENANT SECURITY MANAGEMENT
            </span>

            <h3>Company Access Control</h3>

            <p>
              Manage company modules, approved permissions and role
              assignments.
            </p>
          </div>

          <button
            className="platform-refresh-button"
            onClick={() => void refreshCompanyAccessControl()}
            disabled={
              companyLoading ||
              companyRoleLoading ||
              loadingModules
            }
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {companyError && (
          <div className="platform-error">
            {companyError}
          </div>
        )}

        {companySuccess && (
          <div className="company-success-message">
            <CheckCircle2 size={16} />
            {companySuccess}
          </div>
        )}

        <div className="company-selector-panel">
          <div className="company-selector-label">
            <Building2 size={19} />

            <label htmlFor="company-access-select">
              Select Company
            </label>
          </div>

          <select
            id="company-access-select"
            value={selectedTenantId}
            onChange={event => {
              setCompanySuccess("");
              setCompanyError("");
              setSelectedTenantId(event.target.value);
            }}
          >
            <option value="">Choose a company</option>

            {tenants.map(tenant => (
              <option
                key={tenant.id}
                value={tenant.id}
              >
                {tenant.name}
                {tenant.status ? ` (${tenant.status})` : ""}
              </option>
            ))}
          </select>
        </div>

        {!selectedTenantId ? (
          <div className="access-empty">
            {tenants.length === 0
              ? "No registered companies found."
              : "Select a company to manage its access."}
          </div>
        ) : (
          <>
            {/* COMPANY MODULE MANAGEMENT */}
            <div className="company-access-section">
              <div className="company-section-heading">
                <div>
                  <h4>Company Module Management</h4>

                  <p>
                    Enable or disable modules for{" "}
                    <strong>{selectedTenant?.name}</strong>.
                    Global module availability is respected.
                  </p>
                </div>

                <span className="company-count">
                  {selectedTenant?.tenantModules?.filter(
                    item => item.isEnabled
                  ).length ?? 0}{" "}
                  enabled
                </span>
              </div>

              {loadingModules ? (
                <div className="access-loading">
                  <RefreshCw
                    size={20}
                    className="platform-spinning"
                  />
                  Refreshing company modules...
                </div>
              ) : moduleCatalogue.length === 0 ? (
                <div className="access-empty">
                  No modules were returned by the server.
                </div>
              ) : (
                <div className="company-module-grid">
                  {moduleCatalogue.map(module => {
                    const enabled = getCompanyModuleStatus(module.code);
                    const globallyActive = module.status === "ACTIVE";
                    const updating = updatingModule === module.code;

                    return (
                      <div
                        className="company-module-item"
                        key={module.id}
                      >
                        <div className="company-module-info">
                          <div>
                            <strong>{module.name}</strong>
                            <small>{module.code}</small>
                          </div>

                          <span
                            className={`company-module-status ${
                              enabled ? "enabled" : "disabled"
                            }`}
                          >
                            {enabled ? "Enabled" : "Disabled"}
                          </span>
                        </div>

                        {module.description && (
                          <p>{module.description}</p>
                        )}

                        <div className="company-module-footer">
                          <span className="company-module-global-status">
                            Global: {module.status.replace(/_/g, " ")}
                          </span>

                          <button
                            type="button"
                            className="company-save-button"
                            onClick={() =>
                              void updateCompanyModule(
                                module.code,
                                !enabled
                              )
                            }
                            disabled={
                              updatingModule !== null ||
                              (!enabled && !globallyActive)
                            }
                            title={
                              !enabled && !globallyActive
                                ? "This module is not globally active."
                                : enabled
                                  ? "Disable this module for the company"
                                  : "Enable this module for the company"
                            }
                          >
                            {updating ? (
                              <RefreshCw
                                size={16}
                                className="platform-spinning"
                              />
                            ) : enabled ? (
                              <PowerOff size={16} />
                            ) : (
                              <Power size={16} />
                            )}

                            {updating
                              ? "Updating..."
                              : enabled
                                ? "Disable"
                                : globallyActive
                                  ? "Enable"
                                  : "Unavailable"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* COMPANY APPROVED PERMISSIONS */}
            <div className="company-access-section">
              <div className="company-section-heading">
                <div>
                  <h4>Approved Company Permissions</h4>

                  <p>
                    These permissions define what the selected company
                    is allowed to use.
                  </p>
                </div>

                <span className="company-count">
                  {visibleAllowedPermissionCount} /{" "}
                  {visibleTenantPermissions.length} approved
                </span>
              </div>

              {companyLoading ? (
                <div className="access-loading">
                  <RefreshCw
                    size={20}
                    className="platform-spinning"
                  />
                  Loading company permissions...
                </div>
              ) : visibleTenantPermissions.length === 0 ? (
                <div className="access-empty">
                  No company permissions were returned by the server.
                </div>
              ) : (
                <div className="access-permission-groups">
                  {Object.entries(groupedTenantPermissions).map(
                    ([module, modulePermissions]) => (
                      <div
                        className="access-permission-group"
                        key={module}
                      >
                        <h5>
                          {module.replace(/_/g, " ")}
                        </h5>

                        <div className="company-permission-grid">
                          {modulePermissions.map(permission => {
                            const checked =
                              allowedPermissionSet.has(permission.id);

                            return (
                              <label
                                className={`company-permission-item ${
                                  checked ? "enabled" : ""
                                }`}
                                key={permission.id}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleAllowedPermission(
                                      permission.id
                                    )
                                  }
                                  disabled={companyLoading}
                                />

                                <span className="company-permission-text">
                                  <strong>
                                    {permission.name}
                                  </strong>

                                  <small>
                                    {permission.code}
                                  </small>

                                  {permission.description && (
                                    <small>
                                      {permission.description}
                                    </small>
                                  )}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              <div className="company-save-row">
                <span>
                  {companyPermissionsHaveChanges
                    ? "You have unsaved company permission changes."
                    : "Company permissions are up to date."}
                </span>

                <button
                  className="company-save-button"
                  onClick={() => void saveCompanyPermissions()}
                  disabled={
                    !companyPermissionsHaveChanges ||
                    savingCompanyPermissions ||
                    companyLoading
                  }
                >
                  {savingCompanyPermissions ? (
                    <RefreshCw
                      size={16}
                      className="platform-spinning"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  Save Company Permissions
                </button>
              </div>
            </div>

            {/* COMPANY ROLE PERMISSIONS */}
            <div className="company-access-section">
              <div className="company-section-heading">
                <div>
                  <h4>Company Role Permissions</h4>

                  <p>
                    Assign permissions to a role using only the
                    permissions approved above.
                  </p>
                </div>
              </div>

              <div className="company-role-selector">
                <label htmlFor="company-role-select">
                  Select Company Role
                </label>

                <select
                  id="company-role-select"
                  value={selectedCompanyRole}
                  onChange={event => {
                    setCompanySuccess("");
                    setCompanyError("");
                    setSelectedCompanyRole(event.target.value);
                  }}
                  disabled={companyRoles.length === 0}
                >
                  {companyRoles.map(role => (
                    <option
                      key={role.code}
                      value={role.code}
                    >
                      {role.name} ({role.code})
                    </option>
                  ))}
                </select>
              </div>

              {companyRoleLoading ? (
                <div className="access-loading">
                  <RefreshCw
                    size={20}
                    className="platform-spinning"
                  />
                  Loading role permissions...
                </div>
              ) : companyRoles.length === 0 ? (
                <div className="access-empty">
                  No company roles are available.
                </div>
              ) : allowedCompanyPermissions.length === 0 ? (
                <div className="access-empty">
                  Approve company permissions above before assigning
                  them to roles.
                </div>
              ) : (
                <div className="access-permission-groups">
                  {Object.entries(
                    groupedAllowedCompanyPermissions
                  ).map(([module, modulePermissions]) => (
                    <div
                      className="access-permission-group"
                      key={module}
                    >
                      <h5>
                        {module.replace(/_/g, " ")}
                      </h5>

                      <div className="company-permission-grid">
                        {modulePermissions.map(permission => {
                          const checked =
                            companyRolePermissionIds.includes(
                              permission.id
                            );

                          return (
                            <label
                              className={`company-permission-item ${
                                checked ? "enabled" : ""
                              }`}
                              key={permission.id}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleCompanyRolePermission(
                                    permission.id
                                  )
                                }
                                disabled={
                                  companyRoleLoading ||
                                  companyLoading
                                }
                              />

                              <span className="company-permission-text">
                                <strong>
                                  {permission.name}
                                </strong>

                                <small>
                                  {permission.code}
                                </small>

                                {permission.description && (
                                  <small>
                                    {permission.description}
                                  </small>
                                )}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="company-save-row">
                <span>
                  {companyRoleHasChanges
                    ? "You have unsaved role permission changes."
                    : "Role permissions are up to date."}
                </span>

                <button
                  className="company-save-button"
                  onClick={() =>
                    void saveCompanyRolePermissions()
                  }
                  disabled={
                    !companyRoleHasChanges ||
                    savingRolePermissions ||
                    companyRoleLoading ||
                    companyLoading ||
                    allowedCompanyPermissions.length === 0
                  }
                >
                  {savingRolePermissions ? (
                    <RefreshCw
                      size={16}
                      className="platform-spinning"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  Save Role Permissions
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}

export default PlatformAccessControl;