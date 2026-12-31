"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const CALL_STATUSES = [
  "Scheduled",
  "First Call",
  "Second Call",
  "Final Call",
  "Completed",
] as const;

type CallStatus = (typeof CALL_STATUSES)[number];

type EventRow = {
  id: string;
  event_number?: string | number | null;
  event_name?: string | null;
  name?: string | null;
  title?: string | null;
  division_id?: string | number | null;
  call_status: string;
  updated_at?: string | null;
};

export default function ClerkDashboardPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const { data, error: fetchError } = await supabase
        .from("events")
        .select("*")
        .order("event_number", { ascending: true });

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
      } else {
        setEvents((data as EventRow[]) ?? []);
      }

      setLoading(false);
    }

    init();
    return () => {
      active = false;
    };
  }, [router]);

  async function updateCallStatus(eventRow: EventRow, nextStatus: CallStatus) {
    if (!userId || eventRow.call_status === nextStatus) return;

    setSavingId(eventRow.id);
    setError(null);
    setMessage(null);

    const oldStatus = eventRow.call_status;
    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("events")
      .update({
        call_status: nextStatus,
        updated_at: now,
      })
      .eq("id", eventRow.id);

    if (updateError) {
      setSavingId(null);
      setError(updateError.message);
      return;
    }

    const { error: historyError } = await supabase
      .from("status_history")
      .insert({
        event_id: eventRow.id,
        old_status: oldStatus,
        new_status: nextStatus,
        changed_by: userId,
      });

    setSavingId(null);

    if (historyError) {
      setError(`Updated status, but history log failed: ${historyError.message}`);
    } else {
      setMessage(
        `Event #${eventRow.event_number ?? ""} → ${nextStatus}`
      );
    }

    setEvents((prev) =>
      prev.map((item) =>
        item.id === eventRow.id
          ? { ...item, call_status: nextStatus, updated_at: now }
          : item
      )
    );
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const filtered = events.filter((ev) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const label = ev.event_name ?? ev.name ?? ev.title ?? "";
    return (
      String(ev.event_number ?? "").toLowerCase().includes(q) ||
      String(label).toLowerCase().includes(q) ||
      String(ev.division_id ?? "").toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <main className="p-6">Checking clerk session...</main>;
  }

  return (
    <main className="mx-auto max-w-5xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Clerk Call Board</h1>
          <p className="text-sm text-gray-600">Signed in as {userEmail}</p>
        </div>
        <div className="flex gap-2">
          <a href="/" className="rounded border px-3 py-2 text-sm">
            View Public Board
          </a>
          <button
            onClick={handleSignOut}
            className="rounded bg-slate-900 px-3 py-2 text-sm text-white"
          >
            Sign Out
          </button>
        </div>
      </div>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search event #, name, or division..."
        className="mt-4 w-full rounded border px-3 py-2"
      />

      {message && (
        <p className="mt-3 rounded bg-emerald-50 p-2 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-4 space-y-2">
        {filtered.map((ev) => (
          <div
            key={ev.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded border p-3"
          >
            <div>
              <div className="font-semibold">
                Event #{ev.event_number ?? "—"} —{" "}
                {ev.event_name ?? ev.name ?? ev.title ?? "Untitled"}
              </div>
              <div className="text-xs text-gray-600">
                {ev.division_id ? `Division ${ev.division_id} · ` : ""}
                Current: {ev.call_status}
                {ev.updated_at
                  ? ` · Updated ${new Date(ev.updated_at).toLocaleTimeString(
                      [],
                      {
                        hour: "numeric",
                        minute: "2-digit",
                      }
                    )}`
                  : ""}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CALL_STATUSES.map((status) => {
                const isCurrent = ev.call_status === status;
                return (
                  <button
                    key={status}
                    disabled={savingId === ev.id || isCurrent}
                    onClick={() => updateCallStatus(ev, status)}
                    className={`rounded px-2.5 py-1.5 text-xs font-medium ${
                      isCurrent
                        ? "bg-slate-900 text-white"
                        : "border hover:bg-gray-100"
                    } disabled:opacity-50`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
