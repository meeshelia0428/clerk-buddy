"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, ArrowRight, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";

type MeetRow = {
  id: string;
  name: string;
  slug: string;
  meet_date: string | null;
  venue: string | null;
};

export default function LandingPage() {
  const [meets, setMeets] = useState<MeetRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMeets() {
      const { data } = await supabase
        .from("meets")
        .select("id, name, slug, meet_date, venue")
        .order("meet_date", { ascending: true });

      setMeets((data as MeetRow[]) ?? []);
      setLoading(false);
    }

    loadMeets();
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col">
      <header className="bg-[#0f2544] text-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <img
              src="/clerk-buddy-logo.png"
              alt="Clerk Buddy Logo"
              className="h-10 w-auto rounded bg-white p-1"
            />
            <span className="text-xl font-extrabold tracking-tight">
              CLERK BUDDY
            </span>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <ShieldCheck className="h-4 w-4" />
            Clerk Login
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <div className="text-center">
          <img
            src="/clerk-buddy-logo.png"
            alt="Clerk Buddy - Track Meet Call Board"
            className="mx-auto h-40 w-auto object-contain rounded-xl shadow-sm bg-white p-3"
          />
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-[#0f2544]">
            Live Track Meet Call Board
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Spectators, coaches, and athletes: select your meet below to view
            real-time event calls.
          </p>
        </div>

        <section className="mt-10">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Select a Meet ({meets.length})
          </h2>

          {loading ? (
            <div className="mt-4 rounded-xl bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Loading meets...
            </div>
          ) : meets.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No meets are currently listed.
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {meets.map((meet) => (
                <Link
                  key={meet.id}
                  href={`/meets/${meet.slug}`}
                  className="group flex flex-col justify-between rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-[#0f2544] hover:shadow-md"
                >
                  <div>
                    <h3 className="text-lg font-bold text-[#0f2544] group-hover:text-emerald-700">
                      {meet.name}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                      {meet.meet_date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(`${meet.meet_date}T00:00:00`).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric", year: "numeric" }
                          )}
                        </span>
                      )}
                      {meet.venue && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {meet.venue}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
                    View Live Board
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="py-6 text-center text-xs text-slate-500">
        Are you a meet clerk?{" "}
        <Link href="/login" className="font-semibold text-[#0f2544] underline">
          Sign in here
        </Link>{" "}
        to manage your meet.
      </footer>
    </div>
  );
}
