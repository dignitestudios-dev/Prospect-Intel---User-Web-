import { useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { preloadPlaces, searchPlaces } from "../../lib/draftMap/places";
import { cn } from "../../ui/cn";
import Highlight from "../../ui/Highlight";

const MIN_CHARS = 1;

/**
 * City / state search over data bundled with the app (hometowns with saved coordinates,
 * plus state centre points). Nothing is sent to a server or a third-party geocoder.
 */
export default function PlaceSearch({ selectedLabel, onSelect, onClear }) {
  const listId = useId();
  const [text, setText] = useState(selectedLabel || "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [items, setItems] = useState([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const wrapRef = useRef(null);
  // Typing opens suggestions; applying a place (which also sets the text) must not.
  const typing = useRef(false);

  // Reflect the applied place (also after Back/Forward or clearing elsewhere).
  useEffect(() => {
    typing.current = false;
    setText(selectedLabel || "");
    setItems([]);
    setOpen(false);
  }, [selectedLabel]);

  // Local lookup. The first one loads the place list; later ones are instant.
  useEffect(() => {
    if (!typing.current || text.trim().length < MIN_CHARS) {
      setItems([]);
      setSearching(false);
      return undefined;
    }
    let stale = false;
    setSearching(true);
    setFailed(false);
    searchPlaces(text)
      .then((res) => !stale && setItems(res))
      .catch(() => !stale && (setItems([]), setFailed(true)))
      .finally(() => !stale && setSearching(false));
    return () => {
      stale = true;
    };
  }, [text]);

  // Close when a click lands outside the control.
  useEffect(() => {
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const choose = (item) => {
    if (item.disabled) return;
    typing.current = false;
    setText(item.label);
    setOpen(false);
    onSelect({ lat: item.lat, lng: item.lng, label: item.label, radius: item.radius });
  };

  // Only keyboard moves scroll the list; hovering with the mouse must not make it jump.
  const scrollToActive = useRef(false);
  useEffect(() => {
    if (!scrollToActive.current || !open) return;
    scrollToActive.current = false;
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, listId]);

  const step = (dir) => {
    const enabled = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    const at = enabled.indexOf(active);
    scrollToActive.current = true;
    setActive(enabled[(at + dir + enabled.length) % enabled.length]);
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
          aria-label="Search a US city or state"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={text}
          placeholder="Search a city or state, e.g. Houston"
          onChange={(e) => {
            typing.current = true;
            setText(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => {
            preloadPlaces();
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

      {failed && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          Couldn&apos;t load the place list. Check your connection and try again.
        </p>
      )}

      {showEmpty && (
        <p className="mt-2 text-xs text-ink-500">No match. Try a city that has draft picks, or a state like Texas.</p>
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
              aria-disabled={it.disabled || undefined}
              onMouseEnter={() => !it.disabled && setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(it)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2",
                it.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                i === active && "bg-signal-50",
              )}
            >
              <MapPin className="h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  <Highlight text={it.label} query={text} />
                </span>
                <span className="block text-xs text-ink-500">{it.sub}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
