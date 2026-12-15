
import { z } from "zod";

// Existing platform role permission validation.
export const updateRolePermissionsSchema = z.object({
  permissionIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one permission")
});

// Super Admin: update the permissions approved for a company.
// An empty array is allowed to revoke all company permissions.
export const updateTenantPermissionsSchema = z.object({
  permissionIds: z.array(z.string().min(1))
});

// Super Admin or authorized Company Admin:
// update permissions assigned to a company role.
export const updateTenantRolePermissionsSchema = z.object({
  permissionIds: z.array(z.string().min(1))
});

export type UpdateRolePermissionsInput = z.infer<
  typeof updateRolePermissionsSchema
>;

export type UpdateTenantPermissionsInput = z.infer<
  typeof updateTenantPermissionsSchema
>;

export type UpdateTenantRolePermissionsInput = z.infer<
  typeof updateTenantRolePermissionsSchema
>;
