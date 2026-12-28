import { redirect } from "next/navigation";

// The navbar sends admins to /dashboard/admin. User management is the only
// admin page so far, so it opens directly.
export default function AdminDashboardPage() {
  redirect("/dashboard/admin/users");
}
