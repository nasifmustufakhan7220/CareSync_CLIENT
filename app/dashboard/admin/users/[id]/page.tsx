import type { Metadata } from "next";

import UserDetails from "@/components/admin/user-details";

export const metadata: Metadata = {
  title: "User Details | CareSync",
};

export default async function AdminUserDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <UserDetails key={id} userId={id} />;
}
