// Character grades (PI Score): one source of truth for colour, name and meaning.
// Muted tint + coloured text keeps a table of grades calm to scan.

export const GRADE_SCALE = [
  {
    letter: "A",
    hex: "#059669",
    base: 95,
    name: "Top Tier",
    tone: "bg-emerald-50 text-emerald-800 ring-emerald-600/25",
    dot: "bg-emerald-600",
    meaning:
      "Displays exceptional character characteristics that consistently distinguish him from his peers. Demonstrates strong personal accountability and positively influences those around him. Possesses the character foundation to enhance a program's culture and navigate adversity at the next level.",
  },
  {
    letter: "B",
    hex: "#65A30D",
    base: 82,
    name: "Low Risk",
    tone: "bg-lime-50 text-lime-800 ring-lime-600/25",
    dot: "bg-lime-600",
    meaning:
      "Displays strong overall character characteristics. Coaches and teammates consistently recognize his positive traits. May have areas that require continued development, but possesses a solid character foundation and projects as a positive contributor to a program's culture.",
  },
  {
    letter: "C",
    hex: "#D97706",
    base: 68,
    name: "Adequate Risk",
    tone: "bg-amber-50 text-amber-800 ring-amber-600/25",
    dot: "bg-amber-500",
    meaning:
      "Displays generally acceptable character characteristics but may lack consistency or distinguishing positive traits in certain areas. May require additional structure, guidance, or maturity to maximize his potential.",
  },
  {
    letter: "D",
    hex: "#EA580C",
    base: 52,
    name: "Elevated Risk",
    tone: "bg-orange-50 text-orange-800 ring-orange-600/25",
    dot: "bg-orange-500",
    meaning:
      "Displays notable character deficiencies or recurring behavioral tendencies that could negatively impact his development, performance, or integration into a program. May require significant structure, accountability, and oversight. Warrants additional evaluation.",
  },
  {
    letter: "F",
    hex: "#DC2626",
    base: 30,
    name: "High Risk",
    tone: "bg-red-50 text-red-800 ring-red-600/25",
    dot: "bg-red-600",
    meaning:
      "Displays serious or persistent character concerns that present substantial risk to his development, reliability or a program's culture. Available information warrants significant caution and further investigation before making a recruiting decision.",
  },
];

const NA = {
  letter: "N/A",
  hex: "#94A3B8",
  base: 0,
  name: "Not graded",
  tone: "bg-ink-100 text-ink-500 ring-ink-300/60",
  dot: "bg-ink-300",
  meaning: "",
};

/** "A+" -> { base: "A", modifier: "+", ...scale entry }. Unknown values return the N/A entry. */
export const parseGrade = (value) => {
  if (!value || typeof value !== "string") return { ...NA, base: "", modifier: "" };
  const trimmed = value.trim();
  const base = trimmed.charAt(0).toUpperCase();
  const modifier = trimmed.slice(1).replace("−", "-");
  const entry = GRADE_SCALE.find((g) => g.letter === base);
  if (!entry) return { ...NA, base: "", modifier: "" };
  return { ...entry, base, modifier: modifier === "+" || modifier === "-" ? modifier : "" };
};

export const GRADE_FILTER_OPTIONS = [...GRADE_SCALE.map((g) => g.letter), "N/A"];

/** 0 to 100 for a grade, nudged by + / - (A+ is highest). Not graded = 0. */
export const gradeScore = (value) => {
  const p = parseGrade(value);
  if (!p.base) return 0;
  const entry = GRADE_SCALE.find((s) => s.letter === p.base);
  const nudge = p.modifier === "+" ? 4 : p.modifier === "-" ? -4 : 0;
  return Math.max(4, Math.min(100, entry.base + nudge));
};
