import { redirect } from "next/navigation";

// Staff accounts are managed with every other account under Users and roles.
export default function StaffPage() {
  redirect("/admin/users");
}
