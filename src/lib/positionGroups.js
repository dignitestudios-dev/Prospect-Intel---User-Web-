/**
 * Draft position groups used by the NFL draft APIs.
 * `includes` mirrors the backend's POSITION_GROUPS (nfl-draft.constants.js) exactly: picking a group
 * returns players whose listed draft position is one of these. Keep the two in step.
 * A few hybrid positions (TE/FB, WR/CB, WR/KR) sit in two groups, as they do on the backend.
 */
export const POSITION_GROUPS = [
  { code: "QB", label: "Quarterback", includes: ["QB"] },
  { code: "RB", label: "Running back", includes: ["RB", "FB", "TE/FB"] },
  { code: "WR", label: "Wide receiver", includes: ["WR", "WR/CB", "WR/KR"] },
  { code: "TE", label: "Tight end", includes: ["TE", "TE/FB"] },
  { code: "OL", label: "Offensive line", includes: ["C", "OG", "OL", "OT"] },
  { code: "DL", label: "Defensive line", includes: ["DE", "DT", "NT"] },
  { code: "LB", label: "Linebacker", includes: ["LB"] },
  { code: "DB", label: "Defensive back", includes: ["CB", "DB", "FS", "S", "SS", "WR/CB"] },
  { code: "ST", label: "Special teams", includes: ["K", "LS", "P", "WR/KR"] },
];

/** Plain names for the raw draft positions inside each group. */
export const RAW_POSITION_NAMES = {
  QB: "Quarterback",
  RB: "Running back",
  FB: "Fullback",
  "TE/FB": "Tight end / fullback",
  WR: "Wide receiver",
  "WR/CB": "Wide receiver / cornerback",
  "WR/KR": "Wide receiver / kick returner",
  TE: "Tight end",
  C: "Center",
  OG: "Guard",
  OL: "Offensive lineman",
  OT: "Tackle",
  DE: "Defensive end",
  DT: "Defensive tackle",
  NT: "Nose tackle",
  LB: "Linebacker",
  CB: "Cornerback",
  DB: "Defensive back",
  FS: "Free safety",
  S: "Safety",
  SS: "Strong safety",
  K: "Kicker",
  LS: "Long snapper",
  P: "Punter",
};

export const positionGroup = (code) => POSITION_GROUPS.find((g) => g.code === code);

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
