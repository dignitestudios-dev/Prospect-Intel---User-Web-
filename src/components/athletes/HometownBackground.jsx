import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Home, MapPinOff, Users } from "lucide-react";
import { getHometownBackground } from "../../lib/query/hometownQueries";
import { POSITION_GROUPS, positionLabel, toPositionGroup } from "../../lib/positionGroups";
import Pagination from "../global/Pagination";
import Button from "../../ui/Button";
import EmptyState from "../../ui/EmptyState";
import Segmented from "../../ui/Segmented";
import { cn } from "../../ui/cn";
import { Cell, Pie, PieChart } from "recharts";

const YEAR_MIN = 2000;
const YEAR_MAX = 2026;
const YEAR_OPTIONS = [
  { value: "all", label: `${YEAR_MIN}–${YEAR_MAX}`, from: YEAR_MIN, to: YEAR_MAX },
  { value: "10", label: "Last 10 years", from: YEAR_MAX - 9, to: YEAR_MAX },
  { value: "5", label: "Last 5 years", from: YEAR_MAX - 4, to: YEAR_MAX },
  { value: String(YEAR_MAX), label: `${YEAR_MAX} only`, from: YEAR_MAX, to: YEAR_MAX },
];
const PAGE_SIZE = 10;
const DEFAULT_POSITION = "WR"; // API default, used when the profile position can't be mapped

const UNAVAILABLE_REASON = {
  no_estimate: "The Census has no estimate for this place.",
  provider_unavailable: "Census data couldn't be reached right now.",
  provider_not_configured: "Census data isn't set up yet.",
};

const num = (v) => (Number.isFinite(Number(v)) ? Number(v).toLocaleString("en-US") : "—");
const money = (v) =>
  Number.isFinite(Number(v))
    ? Number(v).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
    : "—";
const pct = (v) => (Number.isFinite(Number(v)) ? `${Number(v).toFixed(1)}%` : "—");
const apiMessage = (err) => err?.response?.data?.message;

/* ---------------------------------- pieces ---------------------------------- */


function Stat({ label, value, note, muted, children }) {
  return (
    <div className="min-w-0 bg-white/70 px-4 py-3.5">
      <div className="truncate text-xs font-medium text-ink-500">{children || label}</div>
      <p className={cn("mt-1.5 text-2xl font-semibold leading-none tracking-tight", muted ? "text-ink-300" : "text-ink")}>
        {value}
      </p>
      {note && <p className="mt-1.5 truncate text-[11px] text-ink-400" title={typeof note === "string" ? note : undefined}>{note}</p>}
    </div>
  );
}

// Fixed colour per group, so a group always keeps its colour from one hometown to the next.
const RACE_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#6a4ce2", "#008a17", "#ec4647"];
const RACE_SLOT = [
  [/white/i, 0],
  [/black|african/i, 1],
  [/hispanic|latino/i, 2],
  [/asian/i, 3],
  [/other|multi|two or more/i, 4],
];
const raceColor = (group, i) => RACE_COLORS[RACE_SLOT.find(([re]) => re.test(group || ""))?.[1] ?? (5 + i) % RACE_COLORS.length];

function RaceDonut({ races }) {
  const [active, setActive] = useState(null);
  const [visible, setVisible] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const boxRef = useRef(null);

  // Mount the chart only once it scrolls into view, so the draw-in animation is actually seen.
  useEffect(() => {
    const el = boxRef.current;
    if (!el || visible) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  // Fallback in case the chart's animation-end callback never fires.
  useEffect(() => {
    if (!visible || drawn) return undefined;
    const t = setTimeout(() => setDrawn(true), 1100);
    return () => clearTimeout(t);
  }, [visible, drawn]);

  const rows = races.map((r, i) => ({
    group: r.group,
    value: Math.max(0, Number(r.percent) || 0),
    color: raceColor(r.group, i),
  }));
  const lead = rows.reduce((a, b) => ((b?.value ?? 0) > (a?.value ?? 0) ? b : a), rows[0]);
  const shown = active != null ? rows[active] : lead;
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  return (
    <div ref={boxRef} className="flex items-center gap-5">
      <div className="relative h-[150px] w-[150px] shrink-0">
        {visible && (
          <PieChart width={150} height={150}>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="group"
              cx="50%"
              cy="50%"
              innerRadius={54}
              outerRadius={72}
              startAngle={90}
              endAngle={-270}
              paddingAngle={rows.length > 1 ? 1.5 : 0}
              cornerRadius={3}
              stroke="none"
              isAnimationActive={!reduceMotion}
              animationBegin={80}
              animationDuration={900}
              animationEasing="ease-out"
              onAnimationEnd={() => setDrawn(true)}
              onMouseEnter={(_, i) => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              {rows.map((r, i) => (
                <Cell
                  key={r.group}
                  fill={r.color}
                  fillOpacity={active == null || active === i ? 1 : 0.28}
                  className="cursor-pointer outline-none transition-[fill-opacity] duration-150"
                />
              ))}
            </Pie>
          </PieChart>
        )}
        <div
          className={cn(
            "pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center transition-opacity duration-300",
            drawn || reduceMotion ? "opacity-100" : "opacity-0",
          )}
          aria-live="polite"
        >
          <span className="text-[22px] font-semibold leading-none tracking-tight text-ink">{pct(shown?.value)}</span>
          <span className="mt-1 max-w-[84px] text-[11px] leading-tight text-ink-500">{shown?.group}</span>
        </div>
      </div>

      <ul className="min-w-0 flex-1 space-y-0.5">
        {rows.map((r, i) => (
          <li
            key={r.group}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition-colors",
              active === i && "bg-ink-900/[0.04]",
            )}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-ink-700" title={r.group}>
              {r.group}
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">{pct(r.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PanelTitle({ title, sub }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
      {sub && <span className="shrink-0 text-[11px] text-ink-400">{sub}</span>}
    </div>
  );
}

function Quiet({ children }) {
  return <p className="rounded-lg bg-ink-900/[0.03] px-3 py-6 text-center text-[13px] text-ink-500">{children}</p>;
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Loading hometown background">
      <div className="h-[84px] rounded-xl bg-ink-100" />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="h-40 rounded-xl bg-ink-100" />
        <div className="h-40 rounded-xl bg-ink-100" />
      </div>
      <div className="h-48 rounded-xl bg-ink-100" />
    </div>
  );
}

function Shell({ children, aside, sub }) {
  return (
    <section id="hometown" className="card scroll-mt-36 [container-type:inline-size]">
      <div className="flex items-start justify-between gap-3 px-5 pb-1 pt-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">Hometown &amp; football background</h2>
          {sub && <p className="mt-0.5 truncate text-xs text-ink-500">{sub}</p>}
        </div>
        {aside}
      </div>
      <div className="px-5 pb-5 pt-3">{children}</div>
    </section>
  );
}

/* --------------------------------- component -------------------------------- */

/**
 * Hometown demographics and nearby NFL draft history for an athlete's hometown.
 * One request (GET /hometown/football-background) feeds every part of the panel.
 */
export default function HometownBackground({ hometown, state, position: rawPosition }) {
  const town = String(hometown || "").trim();
  const st = String(state || "").trim();
  const hasHometown = town.length >= 2 && st.length >= 2;

  const mapped = toPositionGroup(rawPosition);
  const [position, setPosition] = useState(mapped || DEFAULT_POSITION);
  const [years, setYears] = useState("all");
  const [mode, setMode] = useState("radius");
  const [page, setPage] = useState(1);
  const tableRef = useRef(null);

  // A different athlete (same component reused by the router) starts fresh.
  useEffect(() => {
    setPosition(toPositionGroup(rawPosition) || DEFAULT_POSITION);
    setYears("all");
    setMode("radius");
    setPage(1);
  }, [town, st, rawPosition]);

  const range = YEAR_OPTIONS.find((o) => o.value === years) || YEAR_OPTIONS[0];

  const { data, isLoading, isFetching, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["hometownBackground", town.toLowerCase(), st.toUpperCase(), position, range.from, range.to, mode, page],
    queryFn: ({ signal }) =>
      getHometownBackground(
        { hometown: town, state: st, position, yearFrom: range.from, yearTo: range.to, nearbyMode: mode, page, limit: PAGE_SIZE },
        signal,
      ),
    enabled: hasHometown,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 10,
    retry: (count, err) => err?.response?.status >= 500 && count < 1,
    refetchOnWindowFocus: false,
  });

  // Labels follow the values the API actually used (it may normalise what we sent).
  const f = data?.filters || {};
  const summaryMi = f.summaryRadiusMiles ?? 30;
  const positionMi = f.positionRadiusMiles ?? 50;
  const nearbyMi = f.nearbyRadiusMiles ?? 30;

  // Only dim the parts that are actually waiting on new numbers.
  const summaryStale =
    isPlaceholderData && (f.position !== position || f.yearFrom !== range.from || f.yearTo !== range.to);
  const tableStale = isPlaceholderData;

  const changeFilter = (fn) => (v) => {
    fn(v);
    setPage(1);
  };
  const changePage = (n) => {
    setPage(n);
    tableRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const home = data?.hometown;
  const coords = home?.coordinates;
  const placeText = [home?.name || town, home?.state || st].filter(Boolean).join(", ");
  const mapHref = useMemo(() => {
    if (!Number.isFinite(coords?.latitude) || !Number.isFinite(coords?.longitude)) return null;
    const p = new URLSearchParams({
      lat: coords.latitude.toFixed(5),
      lng: coords.longitude.toFixed(5),
      place: placeText,
      r: "50",
      pos: position,
    });
    if (range.from !== YEAR_MIN) p.set("from", String(range.from));
    if (range.to !== YEAR_MAX) p.set("to", String(range.to));
    return `/app/draft-map?${p}`;
  }, [coords?.latitude, coords?.longitude, placeText, position, range.from, range.to]);

  /* ----- no hometown on the profile ----- */
  if (!hasHometown) {
    return (
      <Shell>
        <EmptyState icon={Home} title="No hometown added for this athlete" className="py-8">
          Once a hometown and state are added to the profile, you&apos;ll see local demographics and nearby NFL draft history here.
        </EmptyState>
      </Shell>
    );
  }

  const sub = `${placeText} · ${positionLabel(position)}`;

  if (isLoading) {
    return (
      <Shell sub={sub}>
        <Skeleton />
      </Shell>
    );
  }

  if (isError && !data) {
    const status = error?.response?.status;
    const notFound = status === 404;
    return (
      <Shell sub={sub}>
        <EmptyState
          icon={MapPinOff}
          title={notFound ? "We couldn't locate this hometown" : "Couldn't load the hometown background"}
          className="py-8"
          action={
            !notFound && status !== 400 ? (
              <Button variant="dark" onClick={() => refetch()}>
                Try again
              </Button>
            ) : undefined
          }
        >
          {notFound
            ? `"${town}, ${st}" didn't match a known place. Check the hometown spelling on the profile.`
            : apiMessage(error) || "Check your connection and try again."}
        </EmptyState>
      </Shell>
    );
  }

  const demo = data?.demographics || {};
  const demoOk = demo.status !== "unavailable";
  const demoReason = UNAVAILABLE_REASON[demo.reason] || "Census data isn't available for this place.";
  const races = Array.isArray(demo.racialEthnicDemographics) ? demo.racialEthnicDemographics : [];
  const summary = data?.football?.summary || {};
  const schools = Array.isArray(summary.draftPicksByHighSchool) ? summary.draftPicksByHighSchool : [];
  const nearby = data?.football?.nearbyPicks || {};
  const players = Array.isArray(nearby.players) ? nearby.players : [];
  const pagination = nearby.pagination;
  const stateName = home?.stateName || st;

  const yearsText = `${f.yearFrom ?? range.from}–${f.yearTo ?? range.to}`;
  const totalPicks = pagination?.totalItems;

  return (
    <Shell
      sub={sub}
      aside={
        mapHref && (
          <Link
            to={mapHref}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-semibold text-signal-700 transition-colors hover:bg-signal/10"
          >
            View talent map
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )
      }
    >
      {isError && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
          {apiMessage(error) || "Couldn't refresh this section."}{" "}
          <button type="button" onClick={() => refetch()} className="font-semibold underline">
            Retry
          </button>
        </p>
      )}

      {/* stats: one strip, hairline dividers */}
      <div
        className={cn(
          "grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink-900/[0.07] bg-ink-900/[0.07] transition-opacity",
          "[@container(min-width:640px)]:grid-cols-4",
          summaryStale && "opacity-50",
        )}
      >
        <Stat
          label="Population"
          value={demoOk ? num(demo.population) : "—"}
          muted={!demoOk}
          note={demoOk ? "Hometown residents" : "Not available"}
        />
        <Stat
          label="Median income"
          value={demoOk ? money(demo.medianHouseholdIncome) : "—"}
          muted={!demoOk}
          note={
            demoOk
              ? Number.isFinite(Number(demo.stateMedianHouseholdIncome))
                ? `${stateName}: ${money(demo.stateMedianHouseholdIncome)}`
                : "Household"
              : "Not available"
          }
        />
        <Stat label="Draft picks" value={num(summary.draftPicks?.count ?? 0)} note={`All positions · ${summaryMi} mi`} />
        <Stat
          value={num(summary.positionPicks?.count ?? 0)}
          note={!mapped ? "Profile position not set" : `${positionLabel(position)} · ${positionMi} mi`}
        >
          <label className="inline-flex items-center gap-1">
            <span className="sr-only">Position</span>
            <select
              value={position}
              onChange={(e) => changeFilter(setPosition)(e.target.value)}
              className="-my-0.5 rounded-md border border-ink-900/10 bg-white py-0 pl-1.5 pr-6 text-xs font-semibold text-ink focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/20"
            >
              {POSITION_GROUPS.map((g) => (
                <option key={g.code} value={g.code}>
                  {g.code}
                </option>
              ))}
            </select>
            picks
          </label>
        </Stat>
      </div>

      {/* demographics + high schools */}
      <div className={cn("mt-6 grid gap-6 transition-opacity", "[@container(min-width:640px)]:grid-cols-2 [@container(min-width:640px)]:gap-8", summaryStale && "opacity-50")}>
        <div>
          <PanelTitle title="Racial & ethnic makeup" sub={demoOk && demo.vintage ? `ACS ${demo.vintage}` : undefined} />
          {!demoOk || races.length === 0 ? (
            <Quiet>{demoOk ? "No demographic breakdown for this place." : demoReason}</Quiet>
          ) : (
            <>
              <RaceDonut races={races} />
              <p className="mt-3 text-[11px] leading-snug text-ink-400">
                Hispanic or Latino includes any race; other groups are non-Hispanic.
                {demo.source && ` Source: ${demo.source}.`}
                {demo.cacheStatus === "stale" && " Figures may be out of date."}
              </p>
            </>
          )}
        </div>

        <div>
          <PanelTitle title="Draft picks by high school" sub={`${summaryMi} mi · ${yearsText}`} />
          {schools.length === 0 ? (
            <Quiet>No draft picks from nearby high schools in these years.</Quiet>
          ) : (
            <ol className="-mx-2 max-h-64 overflow-y-auto">
              {schools.map((s, i) => (
                <li
                  key={s.highSchool || `unknown-${i}`}
                  className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-[13px] hover:bg-ink-900/[0.03]"
                >
                  <span className="w-4 shrink-0 text-right text-[11px] font-medium text-ink-400">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-700" title={s.highSchool || undefined}>
                    {s.highSchool || "Unknown"}
                  </span>
                  <span className="shrink-0 rounded-md bg-signal/10 px-1.5 py-0.5 text-xs font-semibold text-signal-700">
                    {num(s.draftPicks)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* nearby picks */}
      <div ref={tableRef} className="mt-7 scroll-mt-36">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h3 className="text-[13px] font-semibold text-ink">
            Nearby NFL draft picks
            {Number.isFinite(totalPicks) && <span className="ml-1.5 font-normal text-ink-400">{num(totalPicks)}</span>}
          </h3>
          <div className="flex items-center gap-2">
            <Segmented
              label="Area"
              value={mode}
              onChange={changeFilter(setMode)}
              options={[
                { value: "hometown", label: "Hometown" },
                { value: "radius", label: `${nearbyMi} mi` },
              ]}
            />
            <select
              aria-label="Draft years"
              value={years}
              onChange={(e) => changeFilter(setYears)(e.target.value)}
              className="h-8 rounded-lg border border-white/80 bg-white/60 py-0 pl-2.5 pr-7 text-[13px] font-medium text-ink focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/20"
            >
              {YEAR_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {players.length === 0 ? (
          <EmptyState icon={Users} title="No nearby draft picks" className={cn("py-8 transition-opacity", tableStale && "opacity-50")}>
            {mode === "hometown"
              ? `No drafted players list ${placeText} as their city in these years. Try the ${nearbyMi} mi area.`
              : "Try a wider range of years."}
          </EmptyState>
        ) : (
          <>
            <ul
              className={cn("mt-3 divide-y divide-ink-900/[0.06] border-y border-ink-900/[0.06] transition-opacity", tableStale && "opacity-50")}
              aria-busy={isFetching}
            >
              {players.map((p) => {
                const where = [p.city, p.stateOrProvince].filter(Boolean).join(", ");
                const meta = [p.highSchool, where].filter(Boolean).join(" · ");
                return (
                  <li key={`${p.year}-${p.overallPick}-${p.player}`} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-8 w-9 shrink-0 items-center justify-center rounded-md bg-ink-900/[0.05] text-[11px] font-semibold text-ink-600">
                      {p.position || "–"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-ink">{p.player || "Unknown player"}</p>
                      <p className="truncate text-xs text-ink-500" title={meta || undefined}>
                        {meta || "—"}
                      </p>
                    </div>
                    <div className="min-w-0 max-w-[40%] shrink-0 text-right">
                      <p className="truncate text-[13px] text-ink-700">{p.college || "—"}</p>
                      <p className="text-xs text-ink-400" title={p.overallPick ? `Overall pick ${p.overallPick}` : undefined}>
                        {p.year ?? "–"}
                        {p.round ? ` · Rd ${p.round}` : ""}
                        {p.overallPick ? ` · #${p.overallPick}` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pagination
              pagination={pagination ? { ...pagination, total: pagination.totalItems } : undefined}
              onPageChange={changePage}
            />
          </>
        )}
      </div>
    </Shell>
  );
}
