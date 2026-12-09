import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, FileSpreadsheet, UserX } from "lucide-react";
import { ErrorToast, SuccessToast } from "../global/Toaster";
import Pagination from "../global/Pagination";
import Button from "../../ui/Button";
import EmptyState from "../../ui/EmptyState";
import { cn } from "../../ui/cn";
import { exportDraftPlayers } from "../../lib/query/draftMapQueries";
import { apiMessage, useDraftPlayers } from "./hooks";

const COLUMNS = [
  { field: "player", label: "Player", cls: "min-w-[11rem]" },
  { field: "position", label: "Pos", cls: "min-w-[5rem]" },
  { field: "year", label: "Year", cls: "min-w-[5rem]" },
  { field: "round", label: "Rd", cls: "min-w-[4.5rem]" },
  { field: "overallPick", label: "Pick", cls: "min-w-[5rem]" },
  { field: "college", label: "College", cls: "min-w-[9rem]" },
  { field: "highSchool", label: "High school", cls: "min-w-[9rem]" },
  { field: "city", label: "Hometown", cls: "min-w-[8rem]" },
  { field: "stateOrProvince", label: "State", cls: "min-w-[5rem]" },
  // The API can't sort by country, so this header is plain text.
  { field: "country", label: "Country", cls: "min-w-[6rem]", sortable: false },
];

const SortIcon = ({ dir }) =>
  dir === "asc" ? (
    <ArrowUp className="h-3.5 w-3.5 text-signal-700" aria-hidden="true" />
  ) : dir === "desc" ? (
    <ArrowDown className="h-3.5 w-3.5 text-signal-700" aria-hidden="true" />
  ) : (
    <ChevronsUpDown className="h-3.5 w-3.5 text-ink-300 group-hover:text-ink-500" aria-hidden="true" />
  );

const dash = (v) => (v === null || v === undefined || v === "" ? <span className="text-ink-300">–</span> : v);

/** Sortable list of every draft pick matching the map filters, with an Excel export of the same set. */
export default function PlayersList({ state }) {
  const { filters, toggleSort, setPage } = state;
  const { sortBy, sortDir, page } = filters;
  const topRef = useRef(null);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading, isFetching, isError, error, refetch } = useDraftPlayers({
    filters,
    sortBy,
    sortDir,
    page,
    enabled: true,
  });

  const rows = data?.data || [];
  const pagination = data?.pagination;
  const total = pagination?.totalItems;
  const refreshing = isFetching && !isLoading;

  const changePage = (n) => {
    setPage(n);
    topRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const onExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportDraftPlayers({ ...filters, sortBy, sortDir });
      SuccessToast("Excel file downloaded");
    } catch (err) {
      ErrorToast(apiMessage(err, "Couldn't create the Excel file. Please try again."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div ref={topRef} className="flex min-h-0 flex-col" aria-busy={isFetching}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-900/10 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            {total === undefined ? "Players" : `${total.toLocaleString()} ${total === 1 ? "player" : "players"}`}
          </h2>
          <p className="text-xs text-ink-500">Same filters as the map. Click a column to sort.</p>
        </div>
        <Button
          variant="secondary"
          onClick={onExport}
          loading={exporting}
          disabled={isLoading || isError || total === 0}
          title={total === 0 ? "Nothing to export for these filters" : undefined}
        >
          {!exporting && <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
          {exporting ? "Preparing…" : "Export to Excel"}
        </Button>
      </div>

      {isError && !data ? (
        <EmptyState
          icon={UserX}
          title="Couldn't load the list"
          className="py-16"
          action={
            <Button variant="dark" onClick={() => refetch()}>
              Try again
            </Button>
          }
        >
          {apiMessage(error)}
        </EmptyState>
      ) : !isLoading && rows.length === 0 ? (
        <EmptyState icon={UserX} title="No players match" className="py-16">
          Try a wider range of years, another position, or a larger radius.
        </EmptyState>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[1100px] border-separate border-spacing-0 text-left text-[13px]">
              <thead className="sticky top-0 z-10">
                <tr>
                  {COLUMNS.map((c) => {
                    const dir = sortBy === c.field ? sortDir : null;
                    return (
                      <th
                        key={c.field}
                        scope="col"
                        aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"}
                        className={cn("border-b border-ink-900/10 bg-white/90 p-0 backdrop-blur", c.cls)}
                      >
                        {c.sortable === false ? (
                          <span className="block whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
                            {c.label}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleSort(c.field)}
                            className="group flex w-full items-center gap-1 whitespace-nowrap px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-ink-500 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
                          >
                            {c.label}
                            <SortIcon dir={dir} />
                          </button>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className={cn("transition-opacity", refreshing && "opacity-50")}>
                {isLoading
                  ? Array.from({ length: 10 }, (_, i) => (
                      <tr key={i} className="animate-pulse">
                        {COLUMNS.map((c) => (
                          <td key={c.field} className="border-b border-ink-900/[0.06] px-3 py-3">
                            <div className="h-3.5 rounded bg-ink-100" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : rows.map((r) => (
                      <tr key={`${r.year}-${r.overallPick}`} className="hover:bg-white/60">
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 font-medium text-ink">{dash(r.player)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5">
                          {r.position ? (
                            <span className="rounded-md bg-ink-100 px-1.5 py-0.5 text-xs font-semibold text-ink-700">{r.position}</span>
                          ) : (
                            dash(null)
                          )}
                        </td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 tabular-nums text-ink-600">{dash(r.year)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 tabular-nums text-ink-600">{dash(r.round)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 tabular-nums text-ink-600">{dash(r.overallPick)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 text-ink-600">{dash(r.college)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 text-ink-600">{dash(r.highSchool)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 text-ink-600">{dash(r.city)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 text-ink-600">{dash(r.stateOrProvince)}</td>
                        <td className="border-b border-ink-900/[0.06] px-3 py-2.5 text-ink-600">{dash(r.country)}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {isError && (
            <p className="mx-4 mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
              {apiMessage(error)}{" "}
              <button type="button" onClick={() => refetch()} className="font-semibold underline">
                Retry
              </button>
            </p>
          )}

          <div className="px-4 pb-3">
            <Pagination
              pagination={pagination ? { ...pagination, total } : undefined}
              onPageChange={changePage}
            />
          </div>
        </>
      )}
    </div>
  );
}
