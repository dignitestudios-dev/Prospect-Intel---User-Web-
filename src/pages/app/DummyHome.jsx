import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Heart, RefreshCw, SearchX, Users } from "lucide-react";
import { exportAthletesCsv, getAthlete, getSchool } from "../../lib/query/queryFn";
import { logActivity } from "../../lib/store/actions/activityActions";
import useDebounce, { useAppDispatch } from "../../lib/store/hook";
import { ErrorToast, SuccessToast } from "../../components/global/Toaster";
import Pagination from "../../components/global/Pagination";
import AthleteResults from "../../components/athletes/AthleteResults";
import { useBulkSave, useOpenAthlete, useToggleSave } from "../../components/athletes/hooks";
import { AppliedChips, FilterBar } from "../../components/athletes/DiscoverFilters";
import { buildAthleteUrl, parseAthleteUrl } from "../../components/athletes/urlFilters";
import { SearchInput, SelectionBar, SortMenu, ViewToggle } from "../../components/athletes/Toolbar";
import Button from "../../ui/Button";
import Segmented from "../../ui/Segmented";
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

const todayStamp = () => new Date().toISOString().slice(0, 10);

const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const SCHOOL_STEP = 40; // colleges loaded per "Show more"

const DummyHome = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  // Search, filters, sort and paging live in the address bar (see urlFilters.js).
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = useRef(null);
  if (!initial.current) initial.current = parseAthleteUrl(searchParams);
  const i0 = initial.current;

  const [page, setPage] = useState(i0.page);
  const [itemsPerPage, setItemsPerPage] = useState(i0.itemsPerPage);
  const [schoolLimit, setSchoolLimit] = useState(SCHOOL_STEP);
  const [search, setSearch] = useState(i0.search);
  const [selectedPosition, setSelectedPosition] = useState(i0.position);
  const [personalPiScore, setPersonalPiScore] = useState(i0.personal);
  const [footballPiScore, setFootBallPiScore] = useState(i0.football);
  const [selectedSchool, setSelectedSchool] = useState(i0.school);
  const [selectedState, setSelectedState] = useState(i0.state);
  const [selectedCity, setSelectedCity] = useState(i0.city);
  const [selectedGradeYear, setSelectedGradeYear] = useState(i0.gradYear);
  const [status, setStatus] = useState(i0.status);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState(i0.sortBy);
  const [sortOrder, setSortOrder] = useState(i0.sortOrder);

  // ---- screen-only state ----
  const [view, setViewState] = useState(readView);
  const [selectedIds, setSelectedIds] = useState([]);
  const [csvExportLoading, setCsvExportLoading] = useState(false);

  const schoolIds = selectedSchool.map((x) => x.id);
  const isActive = status === "active" ? true : status === "inactive" ? false : "";
  const debouncedSearch = useDebounce(search, 500);
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const isFirstMount = useRef(true);

  // A remembered card view must not start on a table-sized page.
  useEffect(() => {
    if (view === "cards" && !CARD_PAGE_SIZES.includes(itemsPerPage)) setItemsPerPage(CARD_PAGE_SIZES[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setView = (v) => {
    setViewState(v);
    // Keep the page size valid for the layout, so the last row of cards is never ragged.
    const sizes = v === "cards" ? CARD_PAGE_SIZES : TABLE_PAGE_SIZES;
    if (!sizes.includes(itemsPerPage)) {
      setItemsPerPage(sizes[0]);
      setPage(1);
    }
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* private mode: the choice just won't persist */
    }
  };

  // State -> address bar (replace, so Back leaves the page instead of stepping through every filter click).
  const lastWritten = useRef(searchParams.toString());
  useEffect(() => {
    const next = buildAthleteUrl({
      search,
      position: selectedPosition,
      gradYear: selectedGradeYear,
      football: footballPiScore,
      personal: personalPiScore,
      school: selectedSchool,
      state: selectedState,
      city: selectedCity,
      status,
      sortBy,
      sortOrder,
      page,
      itemsPerPage,
    });
    const text = next.toString();
    if (text === searchParams.toString()) return;
    lastWritten.current = text;
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedPosition, selectedGradeYear, footballPiScore, personalPiScore, selectedSchool, selectedState, selectedCity, status, sortBy, sortOrder, page, itemsPerPage]);

  // Address bar -> state, when it changes from outside (Back / Forward, or the Athletes link clearing it).
  const urlText = searchParams.toString();
  useEffect(() => {
    if (urlText === lastWritten.current) return;
    lastWritten.current = urlText;
    const u = parseAthleteUrl(new URLSearchParams(urlText));
    setSearch(u.search);
    setSelectedPosition(u.position);
    setSelectedGradeYear(u.gradYear);
    setFootBallPiScore(u.football);
    setPersonalPiScore(u.personal);
    setSelectedSchool(u.school);
    setSelectedState(u.state);
    setSelectedCity(u.city);
    setStatus(u.status);
    setSortBy(u.sortBy);
    setSortOrder(u.sortOrder);
    setItemsPerPage(u.itemsPerPage);
    setPage(u.page);
  }, [urlText]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      "athlete",
      page,
      itemsPerPage,
      debouncedSearch,
      selectedPosition,
      personalPiScore,
      footballPiScore,
      schoolIds,
      selectedGradeYear,
      status,
      selectedCity,
      selectedState,
      sortBy,
      sortOrder,
    ],
    queryFn: () =>
      getAthlete({
        page,
        itemsPerPage,
        search: debouncedSearch,
        positions: selectedPosition,
        personalGrades: personalPiScore,
        footballGrades: footballPiScore,
        schoolIds,
        gradYears: selectedGradeYear,
        isActive,
        selectedCity,
        selectedState,
        sortBy,
        sortOrder,
      }),
    keepPreviousData: true,
    staleTime: 1000 * 60 * 5,
  });

  const { data: schools, isLoading: schoolLoading } = useQuery({
    queryKey: ["school", schoolLimit, debouncedSearchTerm],
    queryFn: () => getSchool({ itemsPerPage: schoolLimit, searchTerm: debouncedSearchTerm }),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });
  const schoolsTotal = schools?.pagination?.totalItems ?? 0;
  const schoolsHasMore = (schools?.data?.length || 0) < schoolsTotal;

  // A changed filter returns to page 1 and logs which filters were applied.
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setPage(1);
    setSelectedIds([]);
    const filters = {
      search,
      position: selectedPosition.join(", "),
      personalPiScore: personalPiScore.join(", "),
      footballPiScore: footballPiScore.join(", "),
      school: selectedSchool.map((x) => x.name).join(", "),
      gradYear: selectedGradeYear.join(", "),
      state: selectedState,
      city: selectedCity,
      status,
    };
    const appliedFilters = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    if (Object.keys(appliedFilters).length > 0) {
      dispatch(
        logActivity({
          title: "Filter Applied",
          description: "User applied filters",
          metaData: { type: "Filters", filter: appliedFilters },
        }),
      );
    }
  }, [
    search,
    selectedPosition,
    personalPiScore,
    footballPiScore,
    selectedSchool,
    selectedGradeYear,
    selectedState,
    selectedCity,
    status,
    dispatch,
  ]);

  // Selection belongs to one page of results.
  useEffect(() => {
    setSelectedIds([]);
  }, [page, itemsPerPage]);

  const athletes = data?.data || [];
  const pagination = data?.pagination;
  const total = pagination?.total ?? pagination?.totalCount ?? athletes.length;

  const openAthlete = useOpenAthlete();
  const { toggle: toggleSave, savingId } = useToggleSave();
  const { run: bulkRun, bulkLoading } = useBulkSave({ onDone: () => setSelectedIds([]) });

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      if (sortOrder === "asc") {
        setSortOrder("desc");
      } else {
        // third click clears the sort
        setSortBy("");
        setSortOrder("asc");
      }
    } else {
      setSortBy(columnKey);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const handleClearAll = () => {
    setSelectedPosition([]);
    setPersonalPiScore([]);
    setFootBallPiScore([]);
    setSelectedGradeYear([]);
    setSelectedCity("");
    setSelectedState("");
    setSelectedSchool([]);
    setSchoolLimit(SCHOOL_STEP);
    setSearch("");
    setStatus("active");
    setPage(1);
    setItemsPerPage(10);
    setSearchTerm("");
    setSortBy("");
    setSortOrder("asc");
  };

  // Exports what the list is showing (same search, filters and status), or only the ticked rows.
  const handleCSVExport = async () => {
    setCsvExportLoading(true);
    try {
      const csv = await exportAthletesCsv({
        search: debouncedSearch,
        positions: selectedPosition,
        personalGrades: personalPiScore,
        footballGrades: footballPiScore,
        schoolIds,
        gradYears: selectedGradeYear,
        isActive,
        selectedCity,
        selectedState,
        ids: selectedIds,
      });
      const url = window.URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `athletes-${todayStamp()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      SuccessToast("Export ready. Your CSV is downloading.");
      setSelectedIds([]);
    } catch (error) {
      ErrorToast(error?.apiMessage || "Export failed. Try again.");
    } finally {
      setCsvExportLoading(false);
    }
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["athlete"] });
  };

  // What the filter bar reads and writes
  const f = {
    position: selectedPosition,
    gradYear: selectedGradeYear,
    footballGrade: footballPiScore,
    personalGrade: personalPiScore,
    school: selectedSchool,
    state: selectedState,
    city: selectedCity,
  };
  // A list setter that ignores "changes" to an identical list, so applying unchanged filters doesn't reset the page.
  const setList = (setter) => (next) => setter((prev) => (sameList(prev, next) ? prev : next));
  const set = {
    position: setList(setSelectedPosition),
    gradYear: setList(setSelectedGradeYear),
    footballGrade: setList(setFootBallPiScore),
    personalGrade: setList(setPersonalPiScore),
    school: setList(setSelectedSchool),
    state: (v) => {
      setSelectedState(v);
      setSelectedCity("");
    },
    city: setSelectedCity,
  };

  const activeCount =
    [selectedPosition, selectedGradeYear, footballPiScore, personalPiScore, selectedSchool].filter((v) => v.length > 0).length +
    (selectedState ? 1 : 0);
  const hasQuery = activeCount > 0 || Boolean(search);

  const emptyState = hasQuery ? (
    <EmptyState
      icon={SearchX}
      title="No athletes match"
      action={
        <Button variant="dark" onClick={handleClearAll}>
          Clear search and filters
        </Button>
      }
    >
      {search
        ? "Search matches athlete names only. Check the spelling, or use the filters for position, class year, college or location."
        : "Remove a filter to widen the list."}
    </EmptyState>
  ) : (
    <EmptyState icon={Users} title={status === "inactive" ? "No archived athletes" : "No athletes yet"}>
      {status === "inactive"
        ? "Archived athletes will appear here."
        : "New athletes appear here as the Prospect Intel team adds them."}
    </EmptyState>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-6 sm:px-6">
      {/* Title row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Athletes</h1>
          <p className="mt-0.5 text-[13px] text-ink-500">Search, filter and review prospect profiles.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Athlete status"
            value={status}
            onChange={(v) => setStatus(v)}
            options={[
              { value: "active", label: "Active" },
              { value: "inactive", label: "Archived" },
            ]}
          />
          <Button
            variant="secondary"
            size="icon"
            onClick={handleRefresh}
            disabled={isFetching}
            aria-label="Refresh results"
            title="Refresh results"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
          <Button variant="secondary" onClick={handleCSVExport} loading={csvExportLoading}>
            {!csvExportLoading && <Download className="h-4 w-4" />}
            {selectedIds.length > 0 ? `Export selected (${selectedIds.length})` : hasQuery ? "Export filtered" : "Export all"}
          </Button>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mt-5 flex flex-wrap items-start gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by athlete name"
          hint="Search matches athlete names only. Use the filters for position, class year, grades, college or location."
          className="w-full md:w-72"
        />
        <FilterBar
          f={f}
          set={set}
          schools={schools}
          schoolsLoading={schoolLoading}
          schoolSearch={searchTerm}
          setSchoolSearch={(v) => {
            setSearchTerm(v);
            setSchoolLimit(SCHOOL_STEP);
          }}
          schoolsTotal={schoolsTotal}
          schoolsHasMore={schoolsHasMore}
          onLoadMoreSchools={() => setSchoolLimit((n) => n + SCHOOL_STEP)}
          activeCount={activeCount}
          onClearAll={handleClearAll}
        />
      </div>

      {/* Results header */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-h-8 flex-wrap items-center gap-3">
          <h2 className="text-[13px] font-medium text-ink-600" aria-live="polite">
            {isLoading ? "Loading athletes" : `${total.toLocaleString()} ${total === 1 ? "athlete" : "athletes"}`}
          </h2>
          <AppliedChips f={f} set={set} />
        </div>
        <div className="flex items-center gap-2">
          <SortMenu
            sortBy={sortBy}
            sortOrder={sortOrder}
            onChange={(v) => {
              setSortBy(v);
              setSortOrder("asc");
              setPage(1);
            }}
            onToggleOrder={() => setSortOrder((o) => (o === "asc" ? "desc" : "asc"))}
          />
          <ViewToggle view={view} onChange={setView} />
        </div>
      </div>

      <div className="mt-2">
        <AthleteResults
          athletes={athletes}
          loading={isLoading}
          view={view}
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          onOpen={openAthlete}
          onToggleSave={(id, wasSaved) => toggleSave(id, { wasSaved })}
          savingId={savingId}
          emptyState={emptyState}
          highlight={debouncedSearch}
        />
        {!isLoading && athletes.length > 0 && (
          <Pagination
            pagination={pagination || { currentPage: 1, totalPages: 1 }}
            onPageChange={(n) => {
              if (n >= 1 && n <= (pagination?.totalPages || 1)) setPage(n);
            }}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={(val) => {
              setItemsPerPage(val);
              setPage(1);
            }}
            itemsPerPageOptions={view === "cards" ? CARD_PAGE_SIZES : TABLE_PAGE_SIZES}
          />
        )}
      </div>

      <SelectionBar count={selectedIds.length} onClear={() => setSelectedIds([])}>
        <Button variant="primary" size="sm" loading={bulkLoading} onClick={() => bulkRun(selectedIds, "save")}>
          {!bulkLoading && <Heart className="h-4 w-4" />}
          Save
        </Button>
        <Button variant="onDark" size="sm" loading={csvExportLoading} onClick={handleCSVExport}>
          {!csvExportLoading && <Download className="h-4 w-4" />}
          Export
        </Button>
      </SelectionBar>
    </div>
  );
};

export default DummyHome;
