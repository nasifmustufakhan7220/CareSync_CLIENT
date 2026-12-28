"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import OperatorSlotForm from "@/components/operator-slot-form";
import OperatorSlotList from "@/components/operator-slot-list";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  getOperatorSlots,
  OperatorSlotApiError,
  type OperatorSlotListItem,
} from "@/lib/api/operator-slots";
import { useSession } from "@/lib/auth-client";

// Turns any loading error into a readable message for the slot list.
function getLoadErrorMessage(error: unknown): string {
  if (error instanceof OperatorSlotApiError || error instanceof AuthTokenError) {
    return error.message;
  }
  return "Could not load your slots. Please try again.";
}

// DashboardShell handles the shared session and role states. This page shows
// the slot-creation form and the operator's own slot list on the same page.
export default function OperatorDashboardPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  // The last finished GET result, tagged with the user it belongs to. Slots or an
  // error from a previous user are never shown for a different sessionUserId.
  const [result, setResult] = useState<{
    userId: string;
    slots: OperatorSlotListItem[];
    error: string | null;
  } | null>(null);
  // True while Retry or a post-creation refresh is running.
  const [reloading, setReloading] = useState(false);

  // Every request gets a number. Only the newest request may update the state,
  // so a slow older response can never overwrite a newer one.
  const latestRequestId = useRef(0);

  // Fetches the full list from GET /api/v1/operator/slots (no query parameters).
  // State is only updated inside the promise callbacks, after the response arrives.
  const fetchSlots = useCallback((userId: string) => {
    const requestId = ++latestRequestId.current;
    const isLatest = () => requestId === latestRequestId.current;

    getOperatorSlots(userId).then(
      (response) => {
        if (!isLatest()) return;
        setResult({ userId, slots: response.items, error: null });
        setReloading(false);
      },
      (loadError: unknown) => {
        if (!isLatest()) return;
        setResult({ userId, slots: [], error: getLoadErrorMessage(loadError) });
        setReloading(false);
      },
    );
  }, []);

  // Initial load, and a fresh load whenever the signed-in user changes.
  useEffect(() => {
    if (!sessionUserId) return;
    fetchSlots(sessionUserId);

    // When the page unmounts or the user changes, ignore any request still in flight.
    return () => {
      latestRequestId.current += 1;
    };
  }, [sessionUserId, fetchSlots]);

  // Retry and post-creation refresh both reload the complete list from the server,
  // so the server decides the latest data and ordering.
  const reloadSlots = useCallback(() => {
    if (!sessionUserId) return;
    setReloading(true);
    fetchSlots(sessionUserId);
  }, [sessionUserId, fetchSlots]);

  // What the list shows is derived from the result. Until the current user's own
  // GET request has finished, the list shows Loading (never the previous user's
  // slots and never the Empty State).
  const hasCurrentResult = result !== null && result.userId === sessionUserId;
  const loading = !hasCurrentResult || reloading;
  const slots = hasCurrentResult ? result.slots : [];
  const error = hasCurrentResult && !reloading ? result.error : null;

  if (!sessionUserId) return null;

  return (
    <div className="space-y-8">
      <OperatorSlotForm sessionUserId={sessionUserId} onCreated={reloadSlots} />
      <OperatorSlotList
        slots={slots}
        loading={loading}
        error={error}
        onRetry={reloadSlots}
        sessionUserId={sessionUserId}
        onChanged={reloadSlots}
      />
    </div>
  );
}
