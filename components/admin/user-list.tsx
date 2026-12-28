"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw } from "lucide-react";

import { StateMessage, UserAvatar, UserBadge } from "@/components/admin/user-display";
import { Button } from "@/components/ui/button";
import {
  getAdminErrorMessage,
  getAdminUsers,
  type AdminUserItem,
  type AdminUsersPage,
  type UserRole,
} from "@/lib/api/admin-users";
import { useSession } from "@/lib/auth-client";
import {
  cardRevealVariants,
  fadeInVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_CARD_HOVER,
  MOTION_CARD_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
} from "@/lib/motion";

type ListFilter = { label: string; role?: UserRole; verificationStatus?: "PENDING" };

const FILTERS: ListFilter[] = [
  { label: "All users" },
  { label: "Pending applications", verificationStatus: "PENDING" },
  { label: "Doctors / Operators", role: "OPERATOR" },
  { label: "Patients", role: "PATIENT" },
  { label: "Admins", role: "ADMIN" },
];

// Every CareSync user as a card. DashboardShell hides this page from other roles;
// the server is the real check and answers only to admins.
export default function UserList() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [filter, setFilter] = useState(FILTERS[0]);
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [data, setData] = useState<AdminUsersPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionUserId) return;

    // Ignore a slow answer if the filter or page changed in the meantime.
    let isCurrent = true;
    getAdminUsers(sessionUserId, {
      role: filter.role,
      verificationStatus: filter.verificationStatus,
      page,
    }).then(
      (result) => {
        if (!isCurrent) return;
        setData(result);
        setLoading(false);
      },
      (reason: unknown) => {
        if (!isCurrent) return;
        setError(getAdminErrorMessage(reason, "Could not load users. Please try again."));
        setLoading(false);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [sessionUserId, filter, page, reloadCount]);

  // Every new request starts from the loading state.
  function startLoading() {
    setLoading(true);
    setError(null);
  }

  function selectFilter(next: ListFilter) {
    if (next === filter) return;
    startLoading();
    setFilter(next);
    setPage(1);
  }

  function goToPage(next: number) {
    startLoading();
    setPage(next);
  }

  function reload() {
    startLoading();
    setReloadCount((count) => count + 1);
  }

  return (
    <section className="w-full space-y-6" aria-labelledby="admin-users-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="admin-users-heading" className="text-xl font-semibold text-foreground">
          Users and doctor applications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Open a card to check the details, review a doctor or change a role.
        </p>
      </motion.div>

      <div role="group" aria-label="Filter users" className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <Button
            key={item.label}
            size="lg"
            variant={item === filter ? "default" : "outline"}
            aria-pressed={item === filter}
            onClick={() => selectFilter(item)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <StateMessage key="loading" title="Loading users" message="Please wait a moment." />
        ) : error || !data ? (
          <StateMessage key="error" title="Could not load users" message={error ?? "Please try again."}>
            <Button variant="outline" size="lg" className="mt-4" onClick={reload}>
              <RotateCw aria-hidden="true" />
              Retry
            </Button>
          </StateMessage>
        ) : data.items.length === 0 ? (
          <StateMessage
            key="empty"
            title={filter.verificationStatus ? "No pending applications" : "No users found"}
            message={
              filter.verificationStatus
                ? "New doctor applications will appear here."
                : "No user matches this filter."
            }
          />
        ) : (
          <motion.div
            key={`${filter.label}-${data.page}`}
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="space-y-6"
          >
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((user, index) => (
                <UserCard key={user.id} user={user} index={index} />
              ))}
            </ul>

            <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {data.total} {data.total === 1 ? "user" : "users"}, page {data.page} of {data.totalPages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="lg" disabled={data.page <= 1} onClick={() => goToPage(data.page - 1)}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  disabled={data.page >= data.totalPages}
                  onClick={() => goToPage(data.page + 1)}
                >
                  Next
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function UserCard({ user, index }: { user: AdminUserItem; index: number }) {
  const isOperator = user.role === "OPERATOR";

  return (
    <motion.li
      variants={cardRevealVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_CARD}
      transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
      whileHover={MOTION_CARD_HOVER}
      whileTap={MOTION_CARD_TAP}
      // min-w-0 lets a long email shorten instead of widening the card on phones.
      className="min-w-0"
    >
      <Link
        href={`/dashboard/admin/users/${user.id}`}
        className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <div className="flex items-start gap-3">
          <UserAvatar user={user} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-foreground">{user.name}</h3>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <div className="mt-2">
              <UserBadge value={user.role} />
            </div>
          </div>
        </div>

        {isOperator ? (
          <p className="truncate text-sm text-foreground">
            {[user.specialtyTitle, user.department].filter(Boolean).join(", ") || "Doctor profile not filled in"}
          </p>
        ) : null}

        <dl className="mt-auto space-y-1.5 border-t border-border pt-3 text-xs">
          {isOperator ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Verification</dt>
              <dd>
                <UserBadge value={user.verificationStatus} />
              </dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Account</dt>
            <dd>
              <UserBadge value={user.accountStatus} />
            </dd>
          </div>
        </dl>
      </Link>
    </motion.li>
  );
}
