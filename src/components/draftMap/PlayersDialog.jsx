import { useEffect, useRef, useState } from "react";
import { UserX } from "lucide-react";
import Dialog from "../../ui/Dialog";
import Button from "../../ui/Button";
import EmptyState from "../../ui/EmptyState";
import Pagination from "../global/Pagination";
import { apiMessage, useLocationPlayers } from "./hooks";

/** Draft picks from one place, under the same year and position filters as the map. */
export default function PlayersDialog({ place, filters, onClose }) {
  const [page, setPage] = useState(1);
  const locationKey = place?.locationKey;

  const topRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => setPage(1), [locationKey]);

  const changePage = (next) => {
    setPage(next);
    if (listRef.current) listRef.current.scrollTop = 0;
    topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useLocationPlayers({
    locationKey,
    filters,
    page,
  });

  const rows = data?.data || [];
  const total = data?.pagination?.totalItems;

  return (
    <Dialog
      open={Boolean(place)}
      onClose={onClose}
      variant="center"
      size="lg"
      title={place?.title}
      description={
        total !== undefined ? `${total.toLocaleString()} ${total === 1 ? "player" : "players"} drafted` : undefined
      }
    >
      {isLoading ? (
        <ul className="animate-pulse space-y-2" aria-label="Loading players">
          {[0, 1, 2, 3, 4].map((i) => (
            <li key={i} className="h-14 rounded-xl bg-ink-100" />
          ))}
        </ul>
      ) : isError ? (
        <EmptyState
          icon={UserX}
          title="Couldn't load players"
          action={
            <Button variant="dark" onClick={() => refetch()}>
              Try again
            </Button>
          }
        >
          {apiMessage(error)}
        </EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState icon={UserX} title="No players for these filters">
          Widen the years or clear a position to see more.
        </EmptyState>
      ) : (
        <div ref={topRef} className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <ul ref={listRef} className="max-h-[60vh] divide-y divide-ink-900/[0.07] overflow-y-auto rounded-xl border border-white/80 bg-white/55">
            {rows.map((r) => (
              <li key={`${r.year}-${r.overallPick}`} className="flex items-center gap-3 px-3 py-2.5">
                <span className="flex h-10 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-ink text-white">
                  <span className="text-sm font-semibold leading-none tabular-nums">#{r.overallPick}</span>
                  <span className="mt-0.5 text-[10px] leading-none text-white/70">Rd {r.round}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{r.player}</p>
                  <p className="truncate text-xs text-ink-500">
                    {[r.college, r.year].filter(Boolean).join(" · ")}
                    {r.cityBasis ? ` · ${r.cityBasis}` : ""}
                  </p>
                </div>
                {r.position && (
                  <span className="shrink-0 rounded-md bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-700">
                    {r.position}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <Pagination compact pagination={data?.pagination} onPageChange={changePage} />
        </div>
      )}
    </Dialog>
  );
}
