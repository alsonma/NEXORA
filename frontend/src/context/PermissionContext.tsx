
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from "react";

import api from "../services/api";

interface PermissionContextType {
  permissions: string[];
  loading: boolean;
  hasPermission: (permission: string) => boolean;
  refreshPermissions: () => Promise<void>;
}

const PermissionContext = createContext<
  PermissionContextType | undefined
>(undefined);

export const PermissionProvider = ({
  children
}: {
  children: ReactNode;
}) => {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshPermissions = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get(
        "/access-control/permissions/me"
      );

      const receivedPermissions =
        response.data?.data?.permissions;

      setPermissions(
        Array.isArray(receivedPermissions)
          ? receivedPermissions
          : []
      );
    } catch (error) {
      console.error("Failed to load permissions:", error);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPermissions();
  }, [refreshPermissions]);

  const hasPermission = useCallback(
    (permission: string) =>
      permissions.includes(permission),
    [permissions]
  );

  return (
    <PermissionContext.Provider
      value={{
        permissions,
        loading,
        hasPermission,
        refreshPermissions
      }}
    >
      {children}
    </PermissionContext.Provider>
  );
};

export const usePermissions = () => {
  const context = useContext(PermissionContext);

  if (!context) {
    throw new Error(
      "usePermissions must be used inside PermissionProvider"
    );
  }

  return context;
};
