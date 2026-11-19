// Loading placeholders. Shapes mirror the real layouts so the page doesn't jump.

export const Skeleton = ({ className = "", style }) => (
  <div className={`animate-pulse rounded-md bg-ink-900/[0.07] ${className}`} style={style} aria-hidden="true" />
);

/** Rows that match the athlete table layout (used inside <tbody>). */
export const TableSkeleton = ({ rows = 6, columns = 8 }) => (
  <>
    {Array.from({ length: rows }).map((_, r) => (
      <tr key={r} className="border-b border-ink-900/[0.06] last:border-0">
        <td className="w-10 py-3.5 pl-4 pr-1">
          <Skeleton className="h-4 w-4" />
        </td>
        <td className="px-3 py-3.5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        </td>
        {Array.from({ length: columns - 2 }).map((_, c) => (
          <td key={c} className="px-3 py-3.5">
            <Skeleton className="h-3.5 w-16" />
          </td>
        ))}
      </tr>
    ))}
  </>
);

export const CardGridSkeleton = ({ count = 6 }) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card space-y-4 p-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-3 w-3/4" />
      </div>
    ))}
  </div>
);

/** Mirrors the athlete profile page: header card, tab bar, main and side columns. */
/**
 * One line of text: a box as tall as the real line (so rows size exactly like the loaded page)
 * with a thinner bar inside it.
 */
const Line = ({ lh = 20, bar = 12, className = "", barClassName = "w-full", barStyle }) => (
  <div className={`flex items-center ${className}`} style={{ height: lh }} aria-hidden="true">
    <Skeleton className={barClassName} style={{ height: bar, ...barStyle }} />
  </div>
);

/** Same frame as the profile's Panel: title row, hairline, p-5 body. */
const SkelPanel = ({ titleW = "w-40", aside, children, className = "", id }) => (
  <div id={id} className={`card ${className}`}>
    <div className="flex items-center justify-between gap-3 border-b border-ink-900/10 px-5 py-3.5">
      <Line lh={20} bar={14} barClassName={titleW} />
      {aside}
    </div>
    <div className="p-5">{children}</div>
  </div>
);

const TAB_WIDTHS = [62, 48, 138, 42, 76];

export const ProfileSkeleton = () => {
  return (
    <div className="mx-auto max-w-[75rem] px-4 pb-12 pt-5 sm:px-6" role="status" aria-label="Loading athlete profile">
      {/* back */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-8 w-[72px] rounded-lg" />
      </div>

      {/* identity */}
      <div className="card overflow-hidden">
        <div className="px-5 py-5 sm:px-7">
          <div className="flex flex-col gap-5">
            <div className="flex min-w-0 gap-4 sm:gap-5">
              <Skeleton className="h-20 w-20 shrink-0 rounded-xl sm:h-24 sm:w-24" />
              <div className="min-w-0 flex-1">
                <Line lh={16} bar={10} barClassName="w-44" />
                <Line lh={30} bar={20} className="mt-1 sm:!h-[35px]" barClassName="w-56 sm:w-72" />
                <Line lh={19.7} bar={12} className="mt-1" barClassName="w-48" />
                <div className="mt-3 flex gap-1.5">
                  <Skeleton className="h-[22px] w-24 rounded-full" />
                  <Skeleton className="h-[22px] w-20 rounded-full" />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-ink-900/10 pt-4">
              <Skeleton className="h-9 w-[138px] rounded-lg" />
              <Skeleton className="h-9 w-[84px] rounded-lg" />
              <Skeleton className="h-9 w-[136px] rounded-lg" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 divide-ink-900/10 border-t border-ink-900/10 bg-white/35 sm:grid-cols-3 lg:grid-cols-6 lg:divide-x">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex min-w-0 items-center gap-3 px-4 py-3.5">
              <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <Line lh={16} bar={10} barClassName="w-12" />
                <Line lh={20} bar={13} barClassName="w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* section tabs */}
      <div className="glass mt-5 flex items-center justify-between gap-3 overflow-hidden rounded-xl px-2">
        <div className="flex gap-0.5">
          {TAB_WIDTHS.map((w, i) => (
            <div key={i} className="px-3 py-3">
              <Line lh={19.7} bar={13} barClassName="" barStyle={{ width: w }} />
            </div>
          ))}
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-[118px] rounded-lg" />
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        {/* main column */}
        <div className="min-w-0 space-y-5">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-ink-900/10 px-5 py-3.5 sm:px-6">
              <Line lh={20} bar={14} barClassName="w-44" />
              <Line lh={16} bar={10} barClassName="w-24" />
            </div>
            <div className="grid md:grid-cols-2 md:divide-x md:divide-ink-900/10">
              {[0, 1].map((i) => (
                <div key={i} className={i === 1 ? "border-t border-ink-900/10 md:border-t-0" : ""}>
                  <div className="flex min-w-0 flex-col p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <Line lh={20} bar={10} barClassName="w-32" />
                      <Skeleton className="h-5 w-10 rounded-full" />
                    </div>

                    <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                      <Skeleton className="h-[92px] w-[92px] shrink-0 rounded-full" />
                      <div className="min-w-0 flex-1">
                        <Line lh={30} bar={22} barClassName="w-28" className="justify-center sm:justify-start" />
                        <div className="mt-1">
                          <Line lh={18} bar={11} barClassName="w-full" />
                          <Line lh={18} bar={11} barClassName="w-2/3" />
                        </div>
                      </div>
                    </div>

                    {/* A to F scale */}
                    <div className="mt-6 flex gap-1">
                      {Array.from({ length: 5 }).map((_, k) => (
                        <div key={k} className="flex-1">
                          <Skeleton className="h-2 rounded-full" />
                          <div className="mt-1.5 flex h-[26.4px] items-center justify-center">
                            <Skeleton className="h-3 w-3" />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 border-t border-ink-900/10 pt-4">
                      <Line lh={16} bar={10} barClassName="w-20" />
                      <div className="mt-1.5">
                        <Line lh={22.75} bar={12} barClassName="w-full" />
                        <Line lh={22.75} bar={12} barClassName="w-full" />
                        <Line lh={22.75} bar={12} barClassName="w-full" />
                        <Line lh={22.75} bar={12} barClassName="w-2/3" />
                      </div>
                    </div>

                    <div className="mt-4 rounded-lg bg-white/45 px-3.5 py-3 ring-1 ring-inset ring-white/80">
                      <Line lh={19.7} bar={10} barClassName="w-full" />
                      <Line lh={19.7} bar={10} barClassName="w-full" />
                      <Line lh={19.7} bar={10} barClassName="w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <SkelPanel titleW="w-36">
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i}>
                  <Line lh={16} bar={10} barClassName="w-24" />
                  <Line lh={22.75} bar={13} className="mt-1" barClassName="w-4/5" />
                  {i > 1 && <Line lh={22.75} bar={13} barClassName="w-1/2" />}
                </div>
              ))}
            </div>
          </SkelPanel>

          <div className="grid gap-5 md:grid-cols-2">
            {[0, 1].map((i) => (
              <SkelPanel key={i} titleW="w-24">
                <div className="space-y-3">
                  {[0, 1, 2].map((j) => (
                    <div key={j} className="flex items-start gap-3">
                      <Skeleton className="mt-0.5 h-5 w-5 shrink-0 rounded-full" />
                      <Line lh={22.75} bar={13} className="flex-1" barClassName={j === 2 ? "w-1/2" : "w-5/6"} />
                    </div>
                  ))}
                </div>
              </SkelPanel>
            ))}
          </div>

          <SkelPanel titleW="w-48" aside={<Skeleton className="h-3 w-28" />}>
            <div className="divide-y divide-ink-900/10">
              {[2, 2, 2, 2, 1].map((lines, i) => (
                <div key={i} className="flex items-start gap-4 py-3.5 first:pt-0 last:pb-0">
                  <Skeleton className="mt-0.5 h-9 min-w-11 shrink-0 rounded-md" />
                  <div className="min-w-0 flex-1">
                    <Line lh={20} bar={13} barClassName="w-28" />
                    <div className="mt-0.5">
                      {Array.from({ length: lines }).map((_, k) => (
                        <Line key={k} lh={21.1} bar={11} barClassName={k === lines - 1 && lines > 1 ? "w-2/3" : "w-full"} />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Line lh={16} bar={10} className="mt-4" barClassName="w-72 max-w-full" />
          </SkelPanel>
        </div>

        {/* side column */}
        <aside className="min-w-0 space-y-5">
          <SkelPanel titleW="w-16" aside={<Skeleton className="h-4 w-4" />}>
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="rounded-lg border border-white/80 bg-white/45 p-3.5">
                  <Line lh={16} bar={10} barClassName="w-14" />
                  <Line lh={20} bar={13} className="mt-0.5" barClassName="w-3/5" />
                  <div className="mt-2.5 space-y-1.5">
                    {[0, 1, 2].map((r) => (
                      <div key={r} className="flex items-center justify-between gap-3" style={{ height: 19.7 }}>
                        <Skeleton className="h-3 w-16" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Line lh={16} bar={10} className="mb-2 mt-5" barClassName="w-14" />
            <div className="rounded-lg border border-white/80 bg-white/45">
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5" style={{ minHeight: 39.5 }}>
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>

            <Line lh={16} bar={10} className="mb-2 mt-5" barClassName="w-24" />
            <div className="rounded-lg border border-white/80 bg-white/45 p-3.5">
              <Skeleton className="mb-1.5 h-4 w-4" />
              <Line lh={21} bar={11} barClassName="w-full" />
              <Line lh={21} bar={11} barClassName="w-4/5" />
            </div>
          </SkelPanel>

          <div className="card p-5">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Line lh={20} bar={13} className="mt-3" barClassName="w-36" />
            <div className="mt-1">
              <Line lh={21.1} bar={11} barClassName="w-full" />
              <Line lh={21.1} bar={11} barClassName="w-2/3" />
            </div>
            <Skeleton className="mt-3.5 h-9 w-full rounded-lg" />
          </div>
        </aside>
      </div>
    </div>
  );
};
