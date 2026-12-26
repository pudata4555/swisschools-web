// The seven roles, what each is called, and where each lands after logging in.

export type Role = "SUPER_ADMIN" | "ADMIN" | "BRANCH_MANAGER" | "COUNSELLOR" | "STUDENT" | "PARTNER" | "INSTITUTION";

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super admin",
  ADMIN: "Admin",
  BRANCH_MANAGER: "Branch manager",
  COUNSELLOR: "Counsellor",
  STUDENT: "Student",
  PARTNER: "Partner (agent)",
  INSTITUTION: "Institution",
};

export const ALL_ROLES = Object.keys(ROLE_LABEL) as Role[];
export const STAFF_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "BRANCH_MANAGER", "COUNSELLOR"];
export const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN"];

export const isStaff = (r?: string | null) => STAFF_ROLES.includes(r as Role);
export const isAdminRole = (r?: string | null) => ADMIN_ROLES.includes(r as Role);

export function homeFor(role?: string | null): string {
  if (isStaff(role)) return "/admin";
  if (role === "PARTNER") return "/partner";
  if (role === "INSTITUTION") return "/institution";
  return "/dashboard";
}
