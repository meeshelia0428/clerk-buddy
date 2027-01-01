"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Radio, Search, MapPin, Clock, RefreshCw, ArrowLeft } from "lucide-react";
import { supabase } from "../../../lib/supabase";

type CallStatus =
  | "Scheduled"
  | "First Call"
  | "Second Call"
  | "Final Call"
  | "Completed";

type EventRow = {
  id: string;
  meet_id: string;
  event_number: string | null;
  event_name: string;
  gender: string | null;
  scheduled_time: string | null;
  call_status: CallStatus;
  updated_at: string;
  division_id: string | null;
  is_enabled?: boolean | null;
  locations: { name: string } | { name: string }[] | null;
};

type MeetRow = {
  id: string;
  name: string;
  venue: string | null;
  slug: string;
};

function getRelationName(
  rel: { name: string } | { name: string }[] | null
): string {
  if (!rel) return "TBD";
  if (Array.isArray(rel)) return rel[0]?.name ?? "TBD";
  return rel.name;
}

const STATUS_BADGE: Record<CallStatus, string> = {
  "Final Call": "bg-red-600 text-white",
  "Second Call": "bg-amber-500 text-slate-950",
  "First Call": "bg-sky-600 text-white",
  Scheduled: "bg-slate-200 text-slate-800",
  Completed: "bg-emerald-700 text-white",
};

export default function MeetBoardPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [meet, setMeet] = useState<MeetRow | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("All");
  const [lastUpdated, setLastUpdated] = useState<string>("—");

  async function loadBoard() {
    if (!slug) return;
    setLoading(true);

    const { data: meetsData } = await supabase
      .from("meets")
      .select("id, name, venue, slug")
      .eq("slug", slug)
      .limit(1);

    const selectedMeet = (meetsData?.[0] as MeetRow) ?? null;
    setMeet(selectedMeet);

    if (selectedMeet) {
      const { data: eventsData } = await supabase
        .from("events")
        .select(
          `
          id,
          meet_id,
          event_number,
          event_name,
          gender,
          scheduled_time,
          call_status,
          updated_at,
          division_id,
          is_enabled,
          locations(name)
        `
        )
        .eq("meet_id", selectedMeet.id)
        .eq("is_enabled", true)
        .order("event_number", { ascending: true });

      setEvents((eventsData as EventRow[]) ?? []);
      setLastUpdated(new Date().toLocaleTimeString());
    }
    setLoading(false);
  }

  useEffect(() => {
    loadBoard();

    const channel = supabase
      .channel(`clerk-buddy-events-${slug}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "events" },
        () => {
          loadBoard();
        }
      )
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [slug]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const divName = (ev.division_id ?? "").toLowerCase();
      const locName = getRelationName(ev.locations).toLowerCase();
      const matchesGender =
        genderFilter === "All" || ev.gender === genderFilter;
      const matchesQuery =
        !q ||
        ev.event_name.toLowerCase().includes(q) ||
        (ev.event_number ?? "").toLowerCase().includes(q) ||
        divName.includes(q) ||
        locName.includes(q);
      return matchesGender && matchesQuery;
    });
  }, [events, search, genderFilter]);

  const counts = useMemo(() => {
    const total = events.length;
    const finalCall = events.filter((e) => e.call_status === "Final Call").length;
    const staging = events.filter(
      (e) => e.call_status === "First Call" || e.call_status === "Second Call"
    ).length;
    const scheduled = events.filter((e) => e.call_status === "Scheduled").length;
    return { total, staging, finalCall, scheduled };
  }, [events]);

  const finalCalls = filtered.filter((e) => e.call_status === "Final Call");
  const stagingCalls = filtered.filter(
    (e) => e.call_status === "First Call" || e.call_status === "Second Call"
  );
  const upcomingCalls = filtered.filter((e) => e.call_status === "Scheduled");
  const completedCalls = filtered.filter((e) => e.call_status === "Completed");

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      <header className="bg-[#0f2544] text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-xs font-medium text-white hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Meets
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/40">
                <Radio className="h-3.5 w-3.5" />
                {connected ? "LIVE" : "CONNECTING"}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
              {meet ? meet.name : "Meet Not Found"}
            </h1>
            {meet?.venue && (
              <p className="text-sm text-slate-200">{meet.venue}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Clerk Login
            </Link>
            <button
              onClick={loadBoard}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3.5 py-2 text-sm font-medium text-white hover:bg-white/20"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Total Events" value={counts.total} accent="border-slate-300" />
          <StatCard label="1st / 2nd Call" value={counts.staging} accent="border-amber-500" />
          <StatCard label="Final Call" value={counts.finalCall} accent="border-red-600" />
          <StatCard label="Scheduled" value={counts.scheduled} accent="border-[#0f2544]" />
        </section>

        <section className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event #, event name, division, or location..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-[#0f2544] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {["All", "Girls", "Boys", "Mixed"].map((g) => (
              <button
                key={g}
                onClick={() => setGenderFilter(g)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  genderFilter === g
                    ? "bg-[#0f2544] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </section>

        <EventSection
          title="Final Call — Report Immediately"
          items={finalCalls}
          emptyText="No events in Final Call right now."
          highlightRed
        />

        <EventSection
          title="Staging — First & Second Call"
          items={stagingCalls}
          emptyText="No events currently in staging."
        />

        <EventSection
          title="Scheduled / Upcoming"
          items={upcomingCalls}
          emptyText="No scheduled events match your filter."
        />

        {completedCalls.length > 0 && (
          <EventSection title="Completed" items={completedCalls} emptyText="" />
        )}

        <footer className="pt-2 text-center text-xs text-slate-500">
          Last synced: {lastUpdated} • Event-level public board (no athlete PII)
        </footer>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className={`rounded-xl border-l-4 bg-white p-4 shadow-sm ${accent}`}>
      <div className="text-3xl font-bold text-[#0f2544]">{value}</div>
      <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
    </div>
  );
}

function EventSection({
  title,
  items,
  emptyText,
  highlightRed = false,
}: {
  title: string;
  items: EventRow[];
  emptyText: string;
  highlightRed?: boolean;
}) {
  return (
    <section className="space-y-3">
      <h2
        className={`text-sm font-bold uppercase tracking-wider ${
          highlightRed ? "text-red-700" : "text-[#0f2544]"
        }`}
      >
        {title} ({items.length})
      </h2>

      {items.length === 0 ? (
        emptyText ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            {emptyText}
          </div>
        ) : null
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((ev) => (
            <div
              key={ev.id}
              className={`rounded-xl bg-white p-4 shadow-sm ring-1 ${
                highlightRed ? "ring-red-300" : "ring-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    {ev.event_number ? `Event #${ev.event_number}` : "Event"}
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {ev.event_name}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                    STATUS_BADGE[ev.call_status]
                  }`}
                >
                  {ev.call_status}
                </span>
              </div>

              <div className="mt-2 text-sm text-slate-700">
                {ev.division_id ?? "TBD"}
                {ev.gender ? ` • ${ev.gender}` : ""}
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {getRelationName(ev.locations)}
                </span>
                {ev.scheduled_time && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {ev.scheduled_time}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
