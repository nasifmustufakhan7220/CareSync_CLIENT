import {
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CalendarX2,
  ChartNoAxesCombined,
  ChartPie,
  CreditCard,
  LayoutDashboard,
  Layers,
  LifeBuoy,
  ReceiptText,
  Settings,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type DashboardRole = "PATIENT" | "OPERATOR" | "ADMIN";

export interface DashboardNavigationItem {
  label: string;
  // A null destination means this page does not exist in the client yet.
  // The sidebar will show it as unavailable instead of inventing a route.
  href: string | null;
  icon: LucideIcon;
}

export interface DashboardNavigation {
  roleLabel: string;
  items: DashboardNavigationItem[];
}

// The only role-to-sidebar mapping used by the dashboard shell.
// Keep unavailable destinations as null until their pages and routes exist.
export const DASHBOARD_NAVIGATION: Record<DashboardRole, DashboardNavigation> = {
  PATIENT: {
    roleLabel: "Patient",
    items: [
      { label: "Dashboard Overview", href: null, icon: LayoutDashboard },
      {
        label: "My Appointments",
        href: "/dashboard/patient/my-appointments",
        icon: CalendarDays,
      },
      {
        label: "Cancel Appointment",
        href: "/dashboard/patient/cancel-appointment",
        icon: CalendarX2,
      },
      {
        label: "Payment History",
        href: "/dashboard/patient/payment-history",
        icon: CreditCard,
      },
      { label: "Profile Settings", href: "/dashboard/profile", icon: UserRound },
    ],
  },
  OPERATOR: {
    roleLabel: "Doctor / Operator",
    items: [
      { label: "Dashboard Overview", href: null, icon: LayoutDashboard },
      {
        label: "Manage Schedule & Slots",
        href: "/dashboard/operator",
        icon: CalendarClock,
      },
      {
        label: "My Patients Queue",
        href: "/dashboard/operator/my-patients",
        icon: UsersRound,
      },
      {
        label: "Analytics & Earnings",
        href: "/dashboard/operator/analytics",
        icon: ChartNoAxesCombined,
      },
      { label: "Profile Settings", href: "/dashboard/profile", icon: UserRound },
    ],
  },
  ADMIN: {
    roleLabel: "Admin",
    items: [
      { label: "Dashboard Overview", href: null, icon: LayoutDashboard },
      {
        label: "Doctor Verification & Management",
        href: "/dashboard/admin/users",
        icon: BadgeCheck,
      },
      { label: "Global Overview Analytics", href: "/dashboard/admin", icon: ChartPie },
      {
        label: "Categories & Departments",
        href: "/dashboard/admin/departments",
        icon: Layers,
      },
      {
        label: "Transaction Audit",
        href: "/dashboard/admin/transactions",
        icon: ReceiptText,
      },
      {
        label: "Support Tickets",
        href: "/dashboard/admin/support-tickets",
        icon: LifeBuoy,
      },
      { label: "Profile Settings", href: "/dashboard/profile", icon: Settings },
    ],
  },
};

// Return navigation only for a role the application explicitly supports.
// Missing or unexpected roles must never fall back to another role's menu.
export function getDashboardNavigation(
  role: string | undefined,
): DashboardNavigation | null {
  if (role === "PATIENT" || role === "OPERATOR" || role === "ADMIN") {
    return DASHBOARD_NAVIGATION[role];
  }

  return null;
}
