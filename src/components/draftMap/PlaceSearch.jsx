import { useEffect, useId, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { resolvePlace, searchPlaces } from "../../lib/draftMap/places";
import { cn } from "../../ui/cn";
import Highlight from "../../ui/Highlight";

// Each lookup is a billed Google request, so wait for three letters and a pause in typing.
const MIN_CHARS = 3;
const DEBOUNCE_MS = 400;

/**
 * Search any place in the world with Google Places Autocomplete.
 */
export default function PlaceSearch({ selectedLabel, onSelect, onClear }) {
  const listId = useId();
  const [text, setText] = useState(selectedLabel || "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [items, setItems] = useState([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const wrapRef = useRef(null);
  // Typing opens suggestions; applying a place (which also sets the text) must not.
  const typing = useRef(false);
  const placesLib = useMapsLibrary("places");
  // Groups the keystrokes and the final pick into one Google billing session, and keeps its
  // results so retyping or deleting back to earlier text doesn't ask Google again.
  const session = useRef(null);

  // Reflect the applied place (also after Back/Forward or clearing elsewhere).
  useEffect(() => {
    typing.current = false;
    setText(selectedLabel || "");
    setItems([]);
    setOpen(false);
  }, [selectedLabel]);

  useEffect(() => {
    if (!typing.current || !placesLib || text.trim().length < MIN_CHARS) {
      setItems([]);
      setSearching(false);
      return undefined;
    }
    const query = text.trim();
    const key = query.toLowerCase();
    setFailed(false);
    const known = session.current?.results.get(key);
    if (known) {
      setItems(known);
      setSearching(false);
      return undefined;
    }
    let stale = false;
    setSearching(true);
    const timer = setTimeout(() => {
      session.current ??= { token: new placesLib.AutocompleteSessionToken(), results: new Map() };
      const { token, results } = session.current;
      searchPlaces(placesLib, query, token)
        .then((res) => {
          results.set(key, res);
          if (!stale) setItems(res);
        })
        .catch(() => !stale && (setItems([]), setFailed(true)))
        .finally(() => !stale && setSearching(false));
    }, DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [text, placesLib]);

  // Close when a click lands outside the control.
  useEffect(() => {
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const choose = async (item) => {
    typing.current = false;
    setText(item.label);
    setOpen(false);
    setFailed(false);
    try {
      onSelect(await resolvePlace(item));
    } catch {
      setFailed(true);
    } finally {
      session.current = null; // the session ends with the pick
    }
  };

  // Only keyboard moves scroll the list; hovering with the mouse must not make it jump.
  const scrollToActive = useRef(false);
  useEffect(() => {
    if (!scrollToActive.current || !open) return;
    scrollToActive.current = false;
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, listId]);

  const step = (dir) => {
    if (!items.length) return;
    scrollToActive.current = true;
    setActive((active + dir + items.length) % items.length);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      step(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter" && open && items[active]) {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const clear = () => {
    typing.current = false;
    setText("");
    setOpen(false);
    onClear();
  };

  const showList = open && items.length > 0;
  const showEmpty = open && !searching && !failed && text.trim().length >= MIN_CHARS && items.length === 0;

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
        <input
          type="text"
          role="combobox"
          aria-label="Search a place"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={text}
          placeholder="Search any place, e.g. Houston"
          onChange={(e) => {
            typing.current = true;
            setText(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onBlur={() => setFocused(false)}
          onFocus={() => {
            setFocused(true);
            if (items.length) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="h-10 w-full rounded-xl border border-ink-200 bg-white/90 pl-9 pr-9 text-sm text-ink placeholder:text-ink-400 focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/20"
        />
        <span className="absolute right-2 top-1/2 -translate-y-1/2">
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin text-ink-400" aria-hidden="true" />
          ) : (
            text && (
              <button
                type="button"
                onClick={clear}
                aria-label="Clear place"
                className="rounded p-0.5 text-ink-400 hover:bg-ink-100 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )
          )}
        </span>
      </div>

      {focused && text.trim().length < MIN_CHARS && (
        <p className="mt-2 text-xs text-ink-500">Type at least {MIN_CHARS} letters to search.</p>
      )}

      {failed && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          Place search isn&apos;t available right now. Please try again.
        </p>
      )}

      {showEmpty && (
        <p className="mt-2 text-xs text-ink-500">No match. Check the spelling.</p>
      )}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-y-auto rounded-xl border border-white/90 bg-white p-1 shadow-lift"
        >
          {items.map((it, i) => (
            <li
              key={it.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(it)}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2",
                i === active && "bg-signal-50",
              )}
            >
              <MapPin className="h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  <Highlight text={it.title} query={text} />
                </span>
                <span className="block text-xs text-ink-500">{it.sub}</span>
              </span>
            </li>
          ))}
          <li className="px-2.5 py-1 text-right text-[10px] text-ink-400" role="presentation">
            Powered by Google
          </li>
        </ul>
      )}
    </div>
  );
}
