import { useEffect, useState } from "react";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import citiesData from "../../static/us";
import Popover from "../../ui/Popover";
import Dialog from "../../ui/Dialog";
import Button from "../../ui/Button";
import CollegeLogo from "../../ui/CollegeLogo";
import GradeStamp from "../../ui/GradeStamp";
import { GRADE_FILTER_OPTIONS, parseGrade } from "../../ui/grades";
import Highlight from "../../ui/Highlight";
import { cn } from "../../ui/cn";

export const POSITIONS = [
  { label: "QB", value: "Quarterback" },
  { label: "RB", value: "Running Back" },
  { label: "WR", value: "Wide Receiver" },
  { label: "TE", value: "Tight End" },
  { label: "OL", value: "Offensive Line" },
  { label: "DL", value: "Defensive Line" },
  { label: "LB", value: "Linebacker" },
  { label: "DB", value: "Defensive Back" },
  { label: "ATH", value: "Athlete" },
  { label: "SP", value: "Specialist" },
];

export const GRAD_YEARS = ["2027", "2028", "2029", "2030", "2031", "2032"];

const STATES = Object.keys(citiesData).sort((a, b) => a.localeCompare(b));

const optionBtn = (active, padded = true) =>
  cn(
    "h-8 whitespace-nowrap rounded-md border text-[13px] font-medium transition-colors",
    padded && "px-3",
    active
      ? "border-signal bg-signal-50 text-signal-700"
      : "border-white/80 bg-white/70 text-ink-600 hover:bg-white",
  );

/* ------------------------------ Filter pieces ------------------------------ */

/** Add the value when it is missing, remove it when it is already there. */
const toggleIn = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** "QB", "QB, WR", "QB +2": what a filter button shows once several values are picked. */
const summarize = (labels) => (labels.length <= 2 ? labels.join(", ") : `${labels[0]} +${labels.length - 1}`);

/** Shown above a multi-select once something is picked. */
function PickedRow({ count, onClear }) {
  if (!count) return null;
  return (
    <div className="mb-2 flex items-center justify-between text-xs text-ink-500">
      <span>{count} selected</span>
      <button type="button" onClick={onClear} className="font-medium text-signal-700 hover:underline">
        Clear
      </button>
    </div>
  );
}

function PositionGrid({ value, onChange }) {
  return (
    <div>
      <PickedRow count={value.length} onClear={() => onChange([])} />
      <div className="grid grid-cols-[repeat(5,minmax(0,1fr))] gap-1.5">
        {POSITIONS.map((p) => {
          const on = value.includes(p.value);
          return (
            <button
              key={p.value}
              type="button"
              title={p.value}
              aria-label={p.value}
              aria-pressed={on}
              onClick={() => onChange(toggleIn(value, p.value))}
              className={optionBtn(on, false)}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function YearGrid({ value, onChange }) {
  return (
    <div>
      <PickedRow count={value.length} onClear={() => onChange([])} />
      <div className="grid grid-cols-3 gap-1.5">
        {GRAD_YEARS.map((y) => {
          const on = value.includes(y);
          return (
            <button
              key={y}
              type="button"
              onClick={() => onChange(toggleIn(value, y))}
              aria-pressed={on}
              className={cn(optionBtn(on, false), "tabular-nums")}
            >
              {y}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GradeGrid({ value, onChange }) {
  return (
    <div>
      <PickedRow count={value.length} onClear={() => onChange([])} />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Character grade">
        {GRADE_FILTER_OPTIONS.map((g) => {
          const active = value.includes(g);
          const meta = parseGrade(g);
          return (
            <button
              key={g}
              type="button"
              onClick={() => onChange(toggleIn(value, g))}
              aria-pressed={active}
              aria-label={g === "N/A" ? "Not graded" : `${g}, ${meta.name}`}
              title={g === "N/A" ? "Not graded" : meta.name}
              className={cn(
                "rounded-lg p-1 transition-colors",
                active ? "bg-signal/10 ring-1 ring-signal" : "hover:bg-ink-900/5",
              )}
            >
              {g === "N/A" ? (
                <span className="inline-flex h-7 min-w-8 items-center justify-center rounded-md bg-ink-100 px-2 text-[13px] font-semibold text-ink-500 ring-1 ring-inset ring-ink-300/60">
                  N/A
                </span>
              ) : (
                <GradeStamp grade={g} size="md" className="min-w-9" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SchoolList({ schools, loading, selected, onChange, search, setSearch, total = 0, hasMore = false, onLoadMore }) {
  const list = schools?.data || [];
  const isSelected = (id) => selected.some((x) => x.id === id);
  const toggle = (s) => onChange(isSelected(s._id) ? selected.filter((x) => x.id !== s._id) : [...selected, { id: s._id, name: s.name }]);

  return (
    <div>
      {selected.length > 0 && (
        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between text-xs text-ink-500">
            <span>{selected.length} selected</span>
            <button type="button" onClick={() => onChange([])} className="font-medium text-signal-700 hover:underline">
              Clear
            </button>
          </div>
          <ul className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto" aria-label="Selected colleges">
            {selected.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onChange(selected.filter((x) => x.id !== c.id))}
                  aria-label={`Remove ${c.name}`}
                  className="group inline-flex h-7 max-w-full items-center gap-1.5 rounded-full bg-signal/10 pl-2.5 pr-1.5 text-xs font-medium text-signal-700 transition-colors hover:bg-signal/20"
                >
                  <span className="max-w-[150px] truncate">{c.name}</span>
                  <X className="h-3 w-3 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search colleges"
          aria-label="Search colleges"
          className="h-9 w-full rounded-lg border border-ink-200 bg-white pl-8 pr-3 text-sm placeholder:text-ink-400 focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/20 [&::-webkit-search-cancel-button]:hidden"
        />
      </div>

      <div className="mt-2 overflow-hidden rounded-lg border border-ink-900/[0.08] bg-white/60">
        <ul className="max-h-64 overflow-y-auto overscroll-contain p-1" role="listbox" aria-multiselectable="true" aria-label="Committed college">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex animate-pulse items-center gap-3 px-2 py-2">
                <span className="h-4 w-4 rounded bg-ink-100" />
                <span className="h-5 w-5 rounded bg-ink-100" />
                <span className="h-3 w-2/3 rounded bg-ink-100" />
              </li>
            ))
          ) : list.length === 0 ? (
            <li className="px-2 py-8 text-center text-[13px] text-ink-500">
              {search ? `No colleges match “${search}”.` : "No colleges yet."}
            </li>
          ) : (
            list.map((s) => {
              const on = isSelected(s._id);
              return (
                <li key={s._id} role="option" aria-selected={on}>
                  <button
                    type="button"
                    onClick={() => toggle(s)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors",
                      on ? "bg-signal-50 font-medium text-signal-700" : "text-ink-700 hover:bg-ink-900/[0.04]",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                        on ? "border-signal bg-signal text-white" : "border-ink-300 bg-white",
                      )}
                      aria-hidden="true"
                    >
                      {on && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <CollegeLogo src={s.logo} className="h-5 w-5" />
                    <span className="min-w-0 flex-1 truncate">
                      <Highlight text={s.name} query={search} />
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
        {!loading && list.length > 0 && (
          <div className="flex items-center justify-between gap-2 border-t border-ink-900/[0.06] bg-ink-900/[0.02] px-3 py-1.5 text-xs text-ink-500">
            <span>
              {hasMore ? `Showing ${list.length} of ${total.toLocaleString()}` : `${list.length} ${list.length === 1 ? "college" : "colleges"}`}
            </span>
            {hasMore && onLoadMore && (
              <button type="button" onClick={onLoadMore} className="font-medium text-signal-700 hover:underline">
                Show more
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LocationFields({ state, city, onState, onCity }) {
  const cities = state ? [...(citiesData[state] || [])].sort((a, b) => a.localeCompare(b)) : [];
  const select =
    "h-9 w-full rounded-md border border-ink-200 bg-white px-2.5 text-sm text-ink focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/20 disabled:bg-ink-50 disabled:text-ink-400";
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-ink-600">State</span>
        <select value={state} onChange={(e) => onState(e.target.value)} className={select}>
          <option value="">All states</option>
          {STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-ink-600">City</span>
        <select value={city} onChange={(e) => onCity(e.target.value)} disabled={!state} className={select}>
          <option value="">{state ? "All cities" : "Choose a state first"}</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="border-b border-ink-900/10 py-4 first:pt-0 last:border-0">
      <h3 className="mb-2.5 text-[13px] font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

/* ------------------------- Slide-over (right-hand) ------------------------- */

const EMPTY_DRAFT = { position: [], gradYear: [], footballGrade: [], personalGrade: [], school: [], state: "", city: "" };

/** How many filter groups have something picked (what the "All filters" badge counts). */
const countGroups = (d) =>
  [d.position, d.gradYear, d.footballGrade, d.personalGrade, d.school].filter((v) => v.length > 0).length + (d.state ? 1 : 0);

/**
 * A second way to filter: every criterion in one right-hand panel.
 * Choices are staged and only applied when "Apply filters" is pressed.
 */
function FilterDrawer({ open, onClose, f, set, schools, schoolsLoading, schoolSearch, setSchoolSearch, schoolsTotal, schoolsHasMore, onLoadMoreSchools }) {
  const [draft, setDraft] = useState(f);

  // Each time the panel opens it starts from what is currently applied.
  useEffect(() => {
    if (open) setDraft(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pick = (key) => (v) => setDraft((p) => ({ ...p, [key]: v }));
  const count = countGroups(draft);

  const apply = () => {
    set.position(draft.position);
    set.gradYear(draft.gradYear);
    set.footballGrade(draft.footballGrade);
    set.personalGrade(draft.personalGrade);
    set.school(draft.school);
    set.state(draft.state); // clears the city...
    set.city(draft.city); // ...then the chosen city is set
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="drawer"
      title="All filters"
      description="Pick one or more in each group, then apply them to the list."
      footer={
        <>
          <Button variant="ghost" onClick={() => setDraft(EMPTY_DRAFT)} disabled={count === 0}>
            Reset
          </Button>
          <Button variant="primary" onClick={apply} data-autofocus>
            Apply filters{count > 0 ? ` (${count})` : ""}
          </Button>
        </>
      }
    >
      <Section title="Position">
        <PositionGrid value={draft.position} onChange={pick("position")} />
      </Section>
      <Section title="Class year">
        <YearGrid value={draft.gradYear} onChange={pick("gradYear")} />
      </Section>
      <Section title="Football character">
        <GradeGrid value={draft.footballGrade} onChange={pick("footballGrade")} />
      </Section>
      <Section title="Personal character">
        <GradeGrid value={draft.personalGrade} onChange={pick("personalGrade")} />
      </Section>
      <Section title="Committed college">
        <SchoolList
          schools={schools}
          loading={schoolsLoading}
          selected={draft.school}
          search={schoolSearch}
          setSearch={setSchoolSearch}
          onChange={pick("school")}
          total={schoolsTotal}
          hasMore={schoolsHasMore}
          onLoadMore={onLoadMoreSchools}
        />
      </Section>
      <Section title="Location">
        <LocationFields
          state={draft.state}
          city={draft.city}
          onState={(v) => setDraft((p) => ({ ...p, state: v, city: "" }))}
          onCity={pick("city")}
        />
      </Section>
    </Dialog>
  );
}

/* ----------------------------- Desktop filter bar ----------------------------- */

function FilterButton({ label, value, triggerProps, open }) {
  const active = Boolean(value);
  return (
    <button
      type="button"
      {...triggerProps}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium backdrop-blur-md transition-colors",
        active
          ? "border-signal/40 bg-signal/10 text-signal-700"
          : "border-white/80 bg-white/65 text-ink-700 shadow-card hover:bg-white",
      )}
    >
      <span>{label}</span>
      {active && <span className="max-w-[120px] truncate font-semibold">{value}</span>}
      <ChevronDown className={cn("h-3.5 w-3.5 opacity-50 transition-transform", open && "rotate-180")} />
    </button>
  );
}

/**
 * All the filtering controls. `f` is the filter state (lists for position, class, grades, college),
 * `set` the setters. Renders popovers from md up and a single "Filters" button (bottom sheet) on phones.
 */
export function FilterBar({
  f,
  set,
  schools,
  schoolsLoading,
  schoolSearch,
  setSchoolSearch,
  schoolsTotal,
  schoolsHasMore,
  onLoadMoreSchools,
  activeCount,
  onClearAll,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const locationLabel = f.city ? `${f.city}, ${f.state}` : f.state;
  const positionLabel = summarize(f.position.map((v) => POSITIONS.find((p) => p.value === v)?.label || v));

  return (
    <>
      {/* md+: one popover per filter (they stay open so several values can be picked) */}
      <div className="hidden flex-wrap items-center gap-2 md:flex">
        <Popover
          label="Position"
          panelClassName="w-72 p-3"
          trigger={({ triggerProps, open }) => (
            <FilterButton label="Position" value={positionLabel} triggerProps={triggerProps} open={open} />
          )}
        >
          <PositionGrid value={f.position} onChange={set.position} />
        </Popover>

        <Popover
          label="Class year"
          panelClassName="w-64 p-3"
          trigger={({ triggerProps, open }) => (
            <FilterButton label="Class" value={summarize(f.gradYear)} triggerProps={triggerProps} open={open} />
          )}
        >
          <YearGrid value={f.gradYear} onChange={set.gradYear} />
        </Popover>

        <Popover
          label="Football character"
          panelClassName="w-80 p-3"
          trigger={({ triggerProps, open }) => (
            <FilterButton label="Football grade" value={summarize(f.footballGrade)} triggerProps={triggerProps} open={open} />
          )}
        >
          <GradeGrid value={f.footballGrade} onChange={set.footballGrade} />
        </Popover>

        <Popover
          label="Personal character"
          panelClassName="w-80 p-3"
          trigger={({ triggerProps, open }) => (
            <FilterButton label="Personal grade" value={summarize(f.personalGrade)} triggerProps={triggerProps} open={open} />
          )}
        >
          <GradeGrid value={f.personalGrade} onChange={set.personalGrade} />
        </Popover>

        <Popover
          label="Committed college"
          panelClassName="w-72 p-3"
          trigger={({ triggerProps, open }) => (
            <FilterButton label="College" value={summarize(f.school.map((s) => s.name))} triggerProps={triggerProps} open={open} />
          )}
        >
          <SchoolList
            schools={schools}
            loading={schoolsLoading}
            selected={f.school}
            search={schoolSearch}
            setSearch={setSchoolSearch}
            onChange={set.school}
            total={schoolsTotal}
            hasMore={schoolsHasMore}
            onLoadMore={onLoadMoreSchools}
          />
        </Popover>

        <Popover
          label="Location"
          panelClassName="w-64 p-3"
          trigger={({ triggerProps, open }) => (
            <FilterButton label="Location" value={locationLabel} triggerProps={triggerProps} open={open} />
          )}
        >
          <LocationFields state={f.state} city={f.city} onState={set.state} onCity={set.city} />
        </Popover>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex h-9 items-center gap-1 rounded-md px-2.5 text-[13px] font-medium text-ink-500 hover:bg-white/60 hover:text-ink"
          >
            Clear all
          </button>
        )}

        <Button variant="secondary" onClick={() => setDrawerOpen(true)} className="ml-auto" aria-haspopup="dialog">
          <SlidersHorizontal className="h-4 w-4" />
          All filters
          {activeCount > 0 && (
            <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-signal px-1.5 text-[11px] font-semibold text-white">
              {activeCount}
            </span>
          )}
        </Button>
        <FilterDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          f={f}
          set={set}
          schools={schools}
          schoolsLoading={schoolsLoading}
          schoolSearch={schoolSearch}
          setSchoolSearch={setSchoolSearch}
          schoolsTotal={schoolsTotal}
          schoolsHasMore={schoolsHasMore}
          onLoadMoreSchools={onLoadMoreSchools}
        />
      </div>

      {/* phones: one button, one sheet */}
      <div className="md:hidden">
        <Button variant="secondary" onClick={() => setSheetOpen(true)} className="w-full justify-center">
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeCount > 0 && (
            <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-signal px-1.5 text-[11px] font-semibold text-white">
              {activeCount}
            </span>
          )}
        </Button>
        <Dialog
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Filters"
          footer={
            <>
              <Button variant="ghost" onClick={onClearAll} disabled={activeCount === 0}>
                Clear all
              </Button>
              <Button variant="primary" onClick={() => setSheetOpen(false)}>
                Show results
              </Button>
            </>
          }
        >
          <Section title="Position">
            <PositionGrid value={f.position} onChange={set.position} />
          </Section>
          <Section title="Class year">
            <YearGrid value={f.gradYear} onChange={set.gradYear} />
          </Section>
          <Section title="Football character">
            <GradeGrid value={f.footballGrade} onChange={set.footballGrade} />
          </Section>
          <Section title="Personal character">
            <GradeGrid value={f.personalGrade} onChange={set.personalGrade} />
          </Section>
          <Section title="Committed college">
            <SchoolList
              schools={schools}
              loading={schoolsLoading}
              selected={f.school}
              search={schoolSearch}
              setSearch={setSchoolSearch}
              onChange={set.school}
              total={schoolsTotal}
              hasMore={schoolsHasMore}
              onLoadMore={onLoadMoreSchools}
            />
          </Section>
          <Section title="Location">
            <LocationFields state={f.state} city={f.city} onState={set.state} onCity={set.city} />
          </Section>
        </Dialog>
      </div>
    </>
  );
}

/* ------------------------------ Applied filters ------------------------------ */

/** One removable chip per picked value, so each can be dropped on its own. */
export function AppliedChips({ f, set }) {
  const chips = [
    ...f.position.map((v) => ({
      key: `position-${v}`,
      label: "Position",
      value: POSITIONS.find((p) => p.value === v)?.label || v,
      clear: () => set.position(f.position.filter((x) => x !== v)),
    })),
    ...f.gradYear.map((v) => ({
      key: `year-${v}`,
      label: "Class",
      value: v,
      clear: () => set.gradYear(f.gradYear.filter((x) => x !== v)),
    })),
    ...f.footballGrade.map((v) => ({
      key: `fb-${v}`,
      label: "Football",
      value: v,
      clear: () => set.footballGrade(f.footballGrade.filter((x) => x !== v)),
    })),
    ...f.personalGrade.map((v) => ({
      key: `pg-${v}`,
      label: "Personal",
      value: v,
      clear: () => set.personalGrade(f.personalGrade.filter((x) => x !== v)),
    })),
    ...f.school.map((s) => ({
      key: `school-${s.id}`,
      label: "College",
      value: s.name,
      clear: () => set.school(f.school.filter((x) => x.id !== s.id)),
    })),
    ...(f.state
      ? [
          {
            key: "loc",
            label: "Location",
            value: f.city ? `${f.city}, ${f.state}` : f.state,
            clear: () => {
              set.city("");
              set.state("");
            },
          },
        ]
      : []),
  ];

  if (chips.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-1.5" aria-label="Applied filters">
      {chips.map((c) => (
        <li key={c.key}>
          <button
            type="button"
            onClick={c.clear}
            aria-label={`Remove ${c.label} filter: ${c.value}`}
            className="group inline-flex h-6 items-center gap-1 rounded-md border border-white/80 bg-white/65 pl-2 pr-1 text-xs text-ink-600 backdrop-blur-md transition-colors hover:bg-white"
          >
            <span className="text-ink-500">{c.label}:</span>
            <span className="max-w-[140px] truncate font-semibold text-ink">{c.value}</span>
            <X className="h-3 w-3 text-ink-400 group-hover:text-ink" />
          </button>
        </li>
      ))}
    </ul>
  );
}
