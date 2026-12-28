"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CircleCheck, RotateCw } from "lucide-react";
import { toast } from "sonner";

import { StateMessage } from "@/components/admin/user-display";
import { StatCardGrid } from "@/components/dashboard/stat-card-grid";
import { Button, buttonVariants } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  getAdminTickets,
  resolveTicket,
  SupportTicketApiError,
  type SupportTicket,
  type SupportTicketList,
  type TicketStatusFilter,
} from "@/lib/api/support-tickets";
import { useSession } from "@/lib/auth-client";
import {
  fadeUpVariants,
  getStaggerDelay,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
} from "@/lib/motion";
import { formatDateTime } from "@/lib/receipt";

const FILTERS: { label: string; status: TicketStatusFilter }[] = [
  { label: "All", status: null },
  { label: "Open", status: "Open" },
  { label: "Resolved", status: "Resolved" },
];

const ROLE_LABELS: Record<string, string> = {
  PATIENT: "Patient",
  OPERATOR: "Doctor / Operator",
  ADMIN: "Admin",
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof SupportTicketApiError || error instanceof AuthTokenError ? error.message : fallback;
}

// Support messages sent from the Contact page (D-014). DashboardShell blocks
// other roles; the server answers admins only.
export default function AdminSupportTicketsPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [status, setStatus] = useState<TicketStatusFilter>(null);
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [data, setData] = useState<SupportTicketList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // The ticket waiting for "Are you sure?".
  const [resolving, setResolving] = useState<SupportTicket | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sessionUserId) return;
    // Ignore a slow answer if the filter or page changed in the meantime.
    let ignore = false;
    getAdminTickets(sessionUserId, status, page).then(
      (list) => {
        if (ignore) return;
        setData(list);
        setLoadError(null);
      },
      (error: unknown) => {
        if (!ignore) setLoadError(getErrorMessage(error, "Could not load the tickets. Please try again."));
      },
    );
    return () => {
      ignore = true;
    };
  }, [sessionUserId, status, page, reloadCount]);

  if (!sessionUserId) return null;

  async function handleResolve() {
    if (!sessionUserId || !resolving) return;
    setSaving(true);
    try {
      await resolveTicket(sessionUserId, resolving.id);
      toast.success("Ticket marked as resolved.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the ticket. Please try again."));
    } finally {
      setSaving(false);
      setResolving(null);
      // Show what the server has now, also after an error.
      setReloadCount((count) => count + 1);
    }
  }

  return (
    <section className="w-full space-y-6" aria-labelledby="tickets-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="tickets-heading" className="text-xl font-semibold text-foreground">
          Support Tickets
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Messages sent from the Contact page, newest first. Times are in Asia/Dhaka.
        </p>
      </motion.div>

      {loadError ? (
        <StateMessage title="Could not load the tickets" message={loadError}>
          <motion.button
            type="button"
            onClick={() => {
              setLoadError(null);
              setReloadCount((count) => count + 1);
            }}
            whileHover={MOTION_INTERACTION_HOVER}
            whileTap={MOTION_INTERACTION_TAP}
            className={buttonVariants({ variant: "outline", className: "mt-4" })}
          >
            <RotateCw aria-hidden="true" />
            Retry
          </motion.button>
        </StateMessage>
      ) : !data ? (
        <StateMessage title="Loading the tickets" message="Please wait a moment." />
      ) : (
        <>
          <StatCardGrid
            className="sm:grid-cols-2"
            cards={[
              { label: "Open", value: String(data.summary.open), hint: "Waiting for the support team" },
              { label: "Resolved", value: String(data.summary.resolved), hint: "Handled by an admin" },
            ]}
          />

          <div role="group" aria-label="Filter tickets" className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <motion.button
                key={filter.label}
                type="button"
                aria-pressed={status === filter.status}
                onClick={() => {
                  setStatus(filter.status);
                  setPage(1);
                }}
                whileHover={MOTION_INTERACTION_HOVER}
                whileTap={MOTION_INTERACTION_TAP}
                className={buttonVariants({
                  variant: status === filter.status ? "default" : "outline",
                  size: "sm",
                })}
              >
                {filter.label}
              </motion.button>
            ))}
          </div>

          {data.tickets.length === 0 ? (
            <StateMessage
              title="No tickets"
              message={
                data.summary.open + data.summary.resolved === 0
                  ? "Messages appear here when users send the Contact form."
                  : "There are no tickets for this filter."
              }
            />
          ) : (
            <ul className="space-y-4">
              {data.tickets.map((ticket, index) => (
                <motion.li
                  key={ticket.id}
                  variants={fadeUpVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={MOTION_VIEWPORT_CARD}
                  transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
                  className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold break-words text-foreground">{ticket.subject}</h3>
                      <p className="mt-1 text-sm break-all text-muted-foreground">
                        {ticket.name} · {ticket.email} · {ROLE_LABELS[ticket.role] ?? ticket.role}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                        ticket.status === "Open"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {ticket.status}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
                    {ticket.message}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                      Sent {formatDateTime(ticket.createdAt)}
                      {ticket.resolvedAt ? ` · Resolved ${formatDateTime(ticket.resolvedAt)}` : ""}
                    </p>
                    {ticket.status === "Open" && (
                      <Button
                        size="sm"
                        onClick={() => setResolving(ticket)}
                        aria-label={`Mark "${ticket.subject}" as resolved`}
                      >
                        <CircleCheck aria-hidden="true" />
                        Mark resolved
                      </Button>
                    )}
                  </div>
                </motion.li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {data.total} {data.total === 1 ? "ticket" : "tickets"}, page {data.page} of {data.totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="lg" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="lg"
                disabled={data.page >= data.totalPages}
                onClick={() => setPage(data.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={resolving !== null}
        title="Mark this ticket as resolved?"
        description={`"${resolving?.subject ?? ""}" from ${resolving?.name ?? "this user"} will be closed. It cannot be opened again.`}
        confirmLabel="Mark resolved"
        busy={saving}
        onConfirm={() => void handleResolve()}
        onClose={() => setResolving(null)}
      />
    </section>
  );
}
