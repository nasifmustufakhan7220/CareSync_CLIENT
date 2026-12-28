import { redirect } from "next/navigation";

// /dashboard/patient is the address the assignment gives for the Patient Dashboard.
// Its first page is My Appointments, so this address opens that page.
export default function PatientDashboardPage() {
  redirect("/dashboard/patient/my-appointments");
}
