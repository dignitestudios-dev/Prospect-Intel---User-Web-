import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart, HeartOff, RefreshCw, SearchX } from "lucide-react";
import useDebounce from "../../lib/store/hook";
import { getAtheleteSave } from "../../lib/query/queryFn";
import Pagination from "../../components/global/Pagination";
import AthleteResults from "../../components/athletes/AthleteResults";
import { useBulkSave, useOpenAthlete, useToggleSave } from "../../components/athletes/hooks";
import { SearchInput, SelectionBar, SortMenu, ViewToggle } from "../../components/athletes/Toolbar";
import Button from "../../ui/Button";
import EmptyState from "../../ui/EmptyState";

const VIEW_KEY = "pi_athlete_view";
// Card view uses multiples of 6 so rows fill the 1, 2 and 3 column grids evenly.
const TABLE_PAGE_SIZES = [10, 25, 50, 100];
const CARD_PAGE_SIZES = [12, 24, 48, 96];
const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === "cards" ? "cards" : "table";
  } catch {
    return "table";
  }
};

// Search, sort and paging live in the address bar (?q=&sort=&dir=desc&page=2&size=25), so a refresh,
// Back or a shared link keeps the same list. Defaults are left out of the link.
const Saved = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setViewState] = useState(readView);
  const sizes = view === "cards" ? CARD_PAGE_SIZES : TABLE_PAGE_SIZES;

  const urlQ = searchParams.get("q") || "";
  const sortBy = searchParams.get("sort") || "";
  const sortOrder = searchParams.get("dir") === "desc" ? "desc" : "asc";
  const page = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);
  const sizeParam = parseInt(searchParams.get("size"), 10);
  const itemsPerPage = sizes.includes(sizeParam) ? sizeParam : sizes[0];

  // Applies changes to the link; an empty or default value removes its key and any change but paging resets to page 1.
  const update = useCallback(
    (patch, { replace = false, keepPage = false } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([k, v]) => {
            if (v === "" || v == null || v === "asc" && k === "dir") next.delete(k);
            else next.set(k, String(v));
          });
          if (!keepPage) next.delete("page");
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  const [search, setSearch] = useState(urlQ);
  const debouncedSearch = useDebounce(search, 400);
  const [selectedIds, setSelectedIds] = useState([]);

  // Typing writes ?q= once the debounce settles (replacing, so Back isn't flooded with keystrokes).
  useEffect(() => {
    if (debouncedSearch !== urlQ) update({ q: debouncedSearch }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Back / Forward or an edited link changes ?q=; mirror it into the input.
  const lastQ = useRef(urlQ);
  useEffect(() => {
    if (urlQ !== lastQ.current) {
      lastQ.current = urlQ;
      if (urlQ !== search) setSearch(urlQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);

  const setView = (v) => {
    setViewState(v);
    // Keep the page size valid for the layout, so the last row of cards is never ragged.
    const next = v === "cards" ? CARD_PAGE_SIZES : TABLE_PAGE_SIZES;
    if (!next.includes(itemsPerPage)) update({ size: "" });
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* ignore */
    }
  };

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["atheletesave", page, itemsPerPage, urlQ, sortBy, sortOrder],
    queryFn: () =>
      getAtheleteSave({
        page,
        itemsPerPage,
        search: urlQ,
        sortBy,
        sortOrder,
      }),
    keepPreviousData: true,
    staleTime: 1000 * 60 * 5,
  });

  const athleteList = useMemo(() => {
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
  }, [data]);

  const totalPages =
    data?.pagination?.totalPages || Math.ceil((athleteList?.length || 0) / itemsPerPage) || 1;

  // totalItems is the count across every page; the list itself only holds the current one.
  const totalResults = data?.pagination?.totalItems ?? athleteList?.length ?? 0;

  // Removing the last athlete on a page leaves it empty, so step back to the last page that has rows.
  const serverPages = data?.pagination?.totalPages;
  useEffect(() => {
    if (isFetching || serverPages === undefined || page <= Math.max(1, serverPages)) return;
    update({ page: serverPages > 1 ? serverPages : "" }, { replace: true, keepPage: true });
  }, [isFetching, serverPages, page, update]);

  // Server-paged responses are used as-is; a plain array is paged here.
  const displayData = useMemo(() => {
    if (data?.pagination) return athleteList;
    const start = (page - 1) * itemsPerPage;
    return athleteList.slice(start, start + itemsPerPage);
  }, [data?.pagination, athleteList, page, itemsPerPage]);

  const openAthlete = useOpenAthlete();
  const { toggle: toggleSave, savingId } = useToggleSave();
  const { run: bulkRun, bulkLoading } = useBulkSave({ onDone: () => setSelectedIds([]) });

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      if (sortOrder === "asc") update({ dir: "desc" });
      else update({ sort: "", dir: "" });
    } else {
      update({ sort: columnKey, dir: "" });
    }
  };

  // Selections belong to the page they were made on.
  useEffect(() => {
    setSelectedIds([]);
  }, [page, itemsPerPage, urlQ]);

  const emptyState = urlQ ? (
    <EmptyState
      icon={SearchX}
      title="No saved athletes match"
      action={
        <Button variant="dark" onClick={() => setSearch("")}>
          Clear search
        </Button>
      }
    >
      Check the spelling, or search by a different name.
    </EmptyState>
  ) : (
    <EmptyState
      icon={HeartOff}
      title="Nothing saved yet"
      action={
        <Link
          to="/app/dashboard"
          className="inline-flex h-9 items-center rounded-md bg-ink px-3.5 text-sm font-medium text-white hover:bg-ink-800"
        >
          Discover athletes
        </Link>
      }
    >
      Tap the heart on any athlete to keep them here for later.
    </EmptyState>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Saved athletes</h1>
          <p className="mt-0.5 text-[13px] text-ink-500">Your shortlist, kept for later review.</p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => refetch()}
          disabled={isFetching}
          aria-label="Refresh saved athletes"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <div className="mt-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search saved athletes" className="max-w-md" />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[13px] font-medium text-ink-600" aria-live="polite">
          {isLoading ? "Loading saved athletes" : `${totalResults.toLocaleString()} saved`}
        </h2>
        <div className="flex items-center gap-2">
          <SortMenu
            sortBy={sortBy}
            sortOrder={sortOrder}
            onChange={(v) => update({ sort: v, dir: "" })}
            onToggleOrder={() => update({ dir: sortOrder === "asc" ? "desc" : "asc" }, { keepPage: true })}
          />
          <ViewToggle view={view} onChange={setView} />
        </div>
      </div>

      <div className="mt-2">
        <AthleteResults
          athletes={displayData}
          loading={isLoading}
          view={view}
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          onOpen={openAthlete}
          onToggleSave={(id) => toggleSave(id, { wasSaved: true })}
          savingId={savingId}
          forceSaved
          emptyState={emptyState}
          highlight={urlQ}
        />
        {!isLoading && displayData.length > 0 && (
          <Pagination
            pagination={{ currentPage: page, totalPages }}
            onPageChange={(n) => update({ page: n > 1 ? n : "" }, { keepPage: true })}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={(v) => update({ size: v === sizes[0] ? "" : v })}
            itemsPerPageOptions={view === "cards" ? CARD_PAGE_SIZES : TABLE_PAGE_SIZES}
          />
        )}
      </div>

      <SelectionBar count={selectedIds.length} onClear={() => setSelectedIds([])}>
        <Button variant="danger" size="sm" loading={bulkLoading} onClick={() => bulkRun(selectedIds, "unsave")}>
          {!bulkLoading && <Heart className="h-4 w-4" />}
          Remove from Saved
        </Button>
      </SelectionBar>
    </div>
  );
};

export default Saved;
