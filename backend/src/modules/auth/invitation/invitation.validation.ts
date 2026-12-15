import { z } from "zod";

export const inviteEmployeeSchema = z.object({
  employeeId: z.string().min(1, "Invalid employee ID")
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(20, "Invalid invitation token"),

  name: z.string().trim().min(2).max(100).optional(),

  password: z.string().min(
    8,
    "Password must contain at least 8 characters"
  )
});

export type InviteEmployeeInput = z.infer<
  typeof inviteEmployeeSchema
>;

export type AcceptInvitationInput = z.infer<
  typeof acceptInvitationSchema
>;