"use client";

import OperatorSlotForm from "@/components/operator-slot-form";
import { useSession } from "@/lib/auth-client";

// DashboardShell handles the shared session and role states. This page only
// keeps the existing slot-creation feature and supplies its session user ID.
export default function OperatorDashboardPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  if (!sessionUserId) return null;

  return <OperatorSlotForm sessionUserId={sessionUserId} />;
}
