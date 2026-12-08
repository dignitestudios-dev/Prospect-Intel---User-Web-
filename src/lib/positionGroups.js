/**
 * Draft position groups used by the NFL draft APIs (same set as the backend's POSITION_GROUPS).
 */
export const POSITION_GROUPS = [
  { code: "QB", label: "Quarterback" },
  { code: "RB", label: "Running back" },
  { code: "WR", label: "Wide receiver" },
  { code: "TE", label: "Tight end" },
  { code: "OL", label: "Offensive line" },
  { code: "DL", label: "Defensive line" },
  { code: "LB", label: "Linebacker" },
  { code: "DB", label: "Defensive back" },
  { code: "ST", label: "Special teams" },
];

export const positionLabel = (code) => POSITION_GROUPS.find((g) => g.code === code)?.label || code;

// Raw positions (as typed on athlete profiles) -> draft group. Mirrors the backend mapping, plus common variants.
const RAW_TO_GROUP = {
  QB: "QB",
  RB: "RB", HB: "RB", TB: "RB", FB: "RB",
  WR: "WR", SLOT: "WR", WIDEOUT: "WR",
  TE: "TE",
  OL: "OL", OT: "OL", OG: "OL", C: "OL", T: "OL", G: "OL", IOL: "OL", LT: "OL", RT: "OL", LG: "OL", RG: "OL",
  DL: "DL", DE: "DL", DT: "DL", NT: "DL", EDGE: "DL",
  LB: "LB", OLB: "LB", ILB: "LB", MLB: "LB",
  DB: "DB", CB: "DB", S: "DB", FS: "DB", SS: "DB", SAF: "DB", SAFETY: "DB", NB: "DB",
  ST: "ST", K: "ST", P: "ST", LS: "ST", KR: "ST", PR: "ST",
};

const NAMED = [
  [/quarter/i, "QB"],
  [/running|half|tail|full\s*back/i, "RB"],
  [/receiver/i, "WR"],
  [/tight/i, "TE"],
  [/offensive|tackle|guard|center|centre/i, "OL"],
  [/defensive\s*(end|tackle|line)|edge/i, "DL"],
  [/linebacker/i, "LB"],
  [/corner|safety|defensive\s*back/i, "DB"],
  [/kicker|punter|snapper|special/i, "ST"],
];

/**
 * Best draft group for a profile position, or null when it can't be told (e.g. "ATH", empty).
 * "QB/S" style values use the first part that maps.
 */
export const toPositionGroup = (raw) => {
  const text = String(raw || "").trim();
  if (!text) return null;
  for (const part of text.toUpperCase().split(/[\s/,|-]+/).filter(Boolean)) {
    if (RAW_TO_GROUP[part]) return RAW_TO_GROUP[part];
  }
  const named = NAMED.find(([re]) => re.test(text));
  return named ? named[1] : null;
};
