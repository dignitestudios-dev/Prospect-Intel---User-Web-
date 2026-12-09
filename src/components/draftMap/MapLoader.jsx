import { useEffect, useState } from "react";

const STEPS_FIRST = ["Warming up the map…", "Scanning hometowns…", "Plotting draft picks…"];
const STEPS_UPDATE = ["Scanning hometowns…", "Counting draft picks…", "Heating up the map…"];

// Where the "hometown" blips light up on the radar (percent of the dial) and when.
const BLIPS = [
  { x: 68, y: 30, d: "0s" },
  { x: 30, y: 38, d: "0.55s" },
  { x: 58, y: 70, d: "1.1s" },
  { x: 24, y: 66, d: "1.65s" },
  { x: 76, y: 58, d: "0.8s" },
];

function Radar() {
  return (
    <span className="relative block h-16 w-16 shrink-0" aria-hidden="true">
      {/* dial */}
      <span className="absolute inset-0 rounded-full bg-signal/[0.07] ring-1 ring-signal/30" />
      <span className="absolute inset-[18%] rounded-full ring-1 ring-signal/20" />
      <span className="absolute inset-[36%] rounded-full ring-1 ring-signal/20" />
      <span className="absolute inset-x-0 top-1/2 h-px bg-signal/15" />
      <span className="absolute inset-y-0 left-1/2 w-px bg-signal/15" />
      {/* sweep */}
      <span
        className="absolute inset-0 animate-radar rounded-full motion-reduce:animate-none"
        style={{ background: "conic-gradient(from 0deg, rgba(10,124,194,0) 0deg, rgba(10,124,194,0.5) 70deg, rgba(10,124,194,0) 72deg)" }}
      />
      {/* blips */}
      {BLIPS.map((b) => (
        <span
          key={`${b.x}-${b.y}`}
          className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 animate-blip rounded-full bg-amber-500 motion-reduce:animate-none"
          style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: b.d }}
        />
      ))}
      {/* centre */}
      <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal shadow-[0_0_0_3px_rgba(10,124,194,0.18)]" />
    </span>
  );
}

/**
 * Loading state for the map: a radar sweeps the dial and "hometown" blips light up while the
 * status line cycles through what is happening. The map stays visible underneath. The badge fades
 * in after a short delay so quick responses never flash it.
 */
export default function MapLoader({ first = false }) {
  const steps = first ? STEPS_FIRST : STEPS_UPDATE;
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % steps.length), 1500);
    return () => clearInterval(t);
  }, [steps.length]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* progress bar */}
      <div className="absolute inset-x-0 top-0 h-[3px] overflow-hidden bg-signal/10" aria-hidden="true">
        <div className="h-full w-1/3 animate-draftbar rounded-full bg-gradient-to-r from-signal/30 via-signal to-signal/30 motion-reduce:animate-none" />
      </div>

      {/* veil + shimmer */}
      <div className="absolute inset-0 animate-fade-in bg-white/35 backdrop-blur-[2px]" aria-hidden="true">
        <div className="absolute inset-y-0 -left-1/2 w-1/2 animate-shimmer bg-gradient-to-r from-transparent via-white/55 to-transparent motion-reduce:hidden" />
      </div>

      {/* badge */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="glass-strong flex animate-loader-in items-center gap-4 rounded-2xl py-3 pl-3.5 pr-6 shadow-pop">
          <Radar />
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-ink">{first ? "Loading the map" : "Updating the map"}</span>
            <span key={i} className="mt-1 block animate-rise-in text-xs text-ink-500">
              {steps[i]}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
