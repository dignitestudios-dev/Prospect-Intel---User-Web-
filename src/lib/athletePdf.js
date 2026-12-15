/* eslint-disable no-irregular-whitespace, no-control-regex -- the text cleaner deliberately matches odd whitespace and non-Latin-1 characters */
// ============================================================
// Athlete profile report (jsPDF)
//
//   generateAthletePDF(athleteDetail, formatDate)
//
// The classic profile layout: title bar, photo + logo beside an Athlete
// Profile table, two columns (family / GPA, coach evaluation, athletic
// background), character cards, other information, strengths and weaknesses.
// Every box wraps its text and continues onto the next page when it is long,
// so nothing is cut off or overlaps. A faint confidential watermark sits on
// every page.
// ============================================================
import { jsPDF } from "jspdf";
import { prospectLogo } from "../assets/export";
import axiosinstance from "../axios";
import { parseGrade } from "../ui/grades";

/* ------------------------------ palette ------------------------------ */
const NAVY = [10, 36, 99];
const WHITE = [255, 255, 255];
const STRIPE = [245, 245, 245];
const LINE = [200, 200, 200];
const INK = [30, 30, 30];
const LABEL = [90, 90, 90];
const MUTED = [140, 140, 140];
const GOOD = [37, 99, 235];
const BAD = [239, 68, 68];

// PI score badge: [background, text]
const BADGE = {
  A: [[11, 61, 46], WHITE],
  B: [[29, 184, 99], WHITE],
  C: [[244, 211, 94], INK],
  D: [[255, 184, 5], INK],
  F: [[255, 58, 58], WHITE],
};

/* ------------------------------ text utils ------------------------------ */
// Built-in PDF fonts are Latin-1 only: normalise anything outside it.
const clean = (str) =>
  String(str)
    .replace(/[‐-―−⁃]/g, "-")
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/…/g, "...")
    .replace(/[  -   　]/g, " ")
    .replace(/[•‣⁄]/g, "-")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/<\/?[a-z][\s\S]*?>/gi, "")
    .replace(/[^\x00-\xFF\n]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();

const empty = (v) => v === undefined || v === null || String(v).trim() === "";
const show = (v, fallback = "Not provided") => (empty(v) ? fallback : clean(v) || fallback);

const titleCase = (t) =>
  String(t)
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\b(nil|fb|iq)\b/gi, (w) => w.toUpperCase());

const phone = (p) => {
  if (empty(p)) return "";
  const digits = String(p).replace(/\D/g, "");
  const n = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return n.length === 10 ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : String(p);
};

/* ------------------------------ image utils ------------------------------ */
// The athlete photo is stored on S3; the API hands it back as bytes so the
// browser isn't blocked by cross-origin rules.
const loadAthletePhoto = async (imageUrl) => {
  if (!imageUrl) return null;
  try {
    const response = await axiosinstance.post("/user/buffer/s3", { s3Url: imageUrl });
    const bytes = response?.data?.data?.data;
    if (!bytes || !bytes.length) return null;
    const arr = new Uint8Array(bytes);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < arr.length; i += chunk) binary += String.fromCharCode(...arr.subarray(i, i + chunk));
    const isPng = arr[0] === 0x89 && arr[1] === 0x50;
    return { data: `data:image/${isPng ? "png" : "jpeg"};base64,${btoa(binary)}`, type: isPng ? "PNG" : "JPEG" };
  } catch {
    return null;
  }
};

const loadLogo = async () => {
  try {
    const res = await fetch(prospectLogo);
    const blob = await res.blob();
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return data;
  } catch {
    return null;
  }
};

/* =============================== generator =============================== */
/** `save: false` skips the download and just returns `{ blob, filename }` (used for emailing). */
export const generateAthletePDF = async (athleteDetail, formatDate = (d) => String(d), { save = true } = {}) => {
  if (!athleteDetail) return null;

  const b = athleteDetail.basicInfo || {};
  const a = athleteDetail.athlete || {};
  const fam = athleteDetail.family || {};
  const ov = athleteDetail.overview || {};

  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const PW = doc.internal.pageSize.getWidth(); // 612
  const PH = doc.internal.pageSize.getHeight(); // 792
  const M = 24; // side margin
  const FULL = PW - M * 2;
  const GUTTER = 10;
  const HALF = (FULL - GUTTER) / 2;
  const HEADER_H = 36;
  const TOP = HEADER_H + 12; // first content line on every page
  const BOTTOM = PH - 30; // last content line on every page
  const PAD = 7;
  const TITLE_H = 22;
  const SIZE = 8.5;
  const LH = 11.5;
  const GAP = 10;

  let page = 1;
  let y = TOP;

  // ---- primitives ----
  const font = (style = "normal", size = SIZE, rgb = INK) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...rgb);
  };
  const fill = (x, top, w, h, rgb) => {
    doc.setFillColor(...rgb);
    doc.rect(x, top, w, h, "F");
  };
  const box = (x, top, w, h) => {
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    doc.rect(x, top, w, h, "S");
  };
  const hline = (x, top, w) => {
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    doc.line(x, top, x + w, top);
  };
  const wrap = (text, w, style = "normal", size = SIZE) => {
    font(style, size);
    return doc.splitTextToSize(clean(text) || " ", w);
  };

  // ---- pages ----
  const header = () => {
    fill(0, 0, PW, HEADER_H, NAVY);
    font("bold", 16, WHITE);
    doc.text("PROSPECT INTEL PLAYER PROFILE", PW / 2, HEADER_H / 2 + 5.5, { align: "center" });
  };
  const goTo = (pos) => {
    page = pos.page;
    y = pos.y;
    doc.setPage(page);
  };
  const here = () => ({ page, y });
  const later = (p, q) => (p.page > q.page || (p.page === q.page && p.y > q.y) ? p : q);
  const nextPage = () => {
    page += 1;
    // A second column may already have created this page.
    if (page > doc.internal.getNumberOfPages()) {
      doc.addPage();
      header();
    } else {
      doc.setPage(page);
    }
    y = TOP;
  };
  const ensure = (h) => {
    if (y + h > BOTTOM) nextPage();
  };

  // ---- boxed card ----
  // rows: [{ label, value, mark, markColor, empty }]
  const layout = (rows, w, labelW) =>
    rows.map((r) => {
      const label = labelW && r.label ? wrap(r.label, labelW - PAD) : [];
      const value = wrap(r.value, w - labelW - PAD * 2, r.empty ? "italic" : "normal");
      const lines = Math.max(label.length, value.length, 1);
      return { ...r, labelLines: label, valueLines: value, lines, h: lines * LH + 7 };
    });
  const cardHeight = ({ rows, w, labelW = 0 }) => TITLE_H + layout(rows, w, labelW).reduce((t, r) => t + r.h, 0);

  const titleBar = (x, w, title, score) => {
    const top = y;
    font("bold", 11);
    doc.text(title, x + PAD, top + 15);
    if (score) {
      const [bg, fg] = BADGE[parseGrade(score).base] || [[156, 163, 175], WHITE];
      const text = `PI Score  ${clean(score)}`;
      font("bold", 8.5, fg);
      const bw = doc.getTextWidth(text) + 12;
      doc.setFillColor(...bg);
      doc.roundedRect(x + w - bw - 5, top + 3.5, bw, 15, 3, 3, "F");
      doc.text(text, x + w - bw + 1, top + 14);
    }
    hline(x, top + TITLE_H, w);
    y += TITLE_H;
  };

  /** Draws from the current position, continuing on new pages as needed. */
  const card = ({ x = M, w = FULL, title, rows, labelW = 0, score, minHeight = 0, stripe = true }) => {
    const items = layout(rows, w, labelW);
    ensure(TITLE_H + Math.min(items[0]?.h || 0, LH * 3 + 7));
    let top = y;
    titleBar(x, w, title, score);
    const split = () => {
      box(x, top, w, y - top);
      nextPage();
      top = y;
      titleBar(x, w, `${title} (continued)`, score);
    };

    items.forEach((r, i) => {
      // Short rows move to the next page whole; long ones are split between lines.
      if (y + r.h > BOTTOM && r.lines <= 6) split();
      let done = 0;
      while (done < r.lines) {
        let fit = Math.min(r.lines - done, Math.floor((BOTTOM - y - 7) / LH));
        if (fit < 1) {
          split();
          continue;
        }
        const h = fit * LH + 7;
        if (stripe && i % 2 === 1) fill(x + 0.5, y, w - 1, h, STRIPE);
        if (r.labelLines.length) {
          font("normal", SIZE, LABEL);
          r.labelLines.slice(done, done + fit).forEach((l, k) => doc.text(l, x + PAD, y + 11 + k * LH));
        }
        if (r.mark && done === 0) {
          font("bold", 10, r.markColor);
          doc.text(r.mark, x + PAD, y + 11);
        }
        font(r.empty ? "italic" : "normal", SIZE, r.empty ? MUTED : INK);
        r.valueLines.slice(done, done + fit).forEach((l, k) => doc.text(l, x + labelW + PAD, y + 11 + k * LH));
        y += h;
        done += fit;
        if (done < r.lines) split();
      }
      if (i < items.length - 1) hline(x, y, w);
    });

    if (minHeight && y - top < minHeight) y = Math.min(top + minHeight, BOTTOM);
    box(x, top, w, y - top);
  };

  /** Two independent columns starting level; continues below the longer one. */
  const columns = (left, right) => {
    const start = here();
    left();
    const endLeft = here();
    goTo(start);
    right();
    goTo(later(endLeft, here()));
  };

  /** Equal-height pair of cards side by side when both fit on one page, otherwise stacked full width. */
  const pair = (first, second) => {
    const h = Math.max(cardHeight({ ...first, w: HALF }), cardHeight({ ...second, w: HALF }));
    if (h > BOTTOM - TOP) {
      card(first);
      y += GAP;
      card(second);
      return;
    }
    ensure(h);
    columns(
      () => card({ ...first, x: M, w: HALF, minHeight: h }),
      () => card({ ...second, x: M + HALF + GUTTER, w: HALF, minHeight: h }),
    );
  };

  // ============================================================
  // Photo + logo  |  Athlete Profile
  // ============================================================
  header();
  const [photo, logo] = await Promise.all([loadAthletePhoto(b.image), loadLogo()]);

  const PHW = 120;
  const PHH = 140;
  const placeholder = () => {
    fill(M, TOP, PHW, PHH, [230, 230, 230]);
    font("italic", 8, MUTED);
    doc.text("Athlete Photo Not Provided", M + PHW / 2, TOP + PHH / 2, { align: "center" });
  };
  if (photo) {
    try {
      // Cover-crop so the picture is never stretched.
      const props = doc.getImageProperties(photo.data);
      const scale = Math.max(PHW / props.width, PHH / props.height);
      const w = props.width * scale;
      const h = props.height * scale;
      doc.saveGraphicsState();
      doc.rect(M, TOP, PHW, PHH, null);
      doc.clip();
      doc.discardPath();
      doc.addImage(photo.data, photo.type, M + (PHW - w) / 2, TOP + (PHH - h) / 2, w, h);
      doc.restoreGraphicsState();
    } catch {
      placeholder();
    }
  } else {
    placeholder();
  }
  box(M, TOP, PHW, PHH);
  if (logo) {
    try {
      doc.addImage(logo, "PNG", M + PHW + 10, TOP + 10, 90, 90);
    } catch {
      /* the logo is decorative */
    }
  }

  const tags = (Array.isArray(b.status) ? b.status : []).filter(Boolean).map((t) => titleCase(String(t).trim()));
  const value = (v) => show(v, "N/A");
  const RIGHT_X = M + HALF + GUTTER;
  card({
    x: RIGHT_X,
    w: HALF,
    labelW: 92,
    title: "Athlete Profile",
    rows: [
      { label: "Name", value: value(b.name) },
      { label: "Position", value: value(b.position) },
      { label: "HS", value: value(b.schoolName) },
      { label: "Hometown", value: value(b.hometown) },
      { label: "State", value: value(b.state) },
      { label: "Grad Year", value: value(b.gradYear) },
      { label: "Ht", value: value(b.height) },
      { label: "Wt", value: empty(b.weight) ? "N/A" : `${clean(b.weight)} lb` },
      { label: "Committed College", value: show(b.committedCollege?.name, "None yet") },
      { label: "Current Status", value: tags.length ? tags.join(", ") : "N/A" },
    ],
  });
  y = Math.max(y, page === 1 ? TOP + PHH : y) + GAP;

  // ============================================================
  // Family  |  GPA, coach evaluation, athletic background
  // ============================================================
  const siblings = Array.isArray(fam.siblings) ? fam.siblings : [];
  const siblingText = siblings.length
    ? siblings
        .map((s) => `${s?.type ? `${s.type}: ` : ""}${s?.name || "Unknown"}${s?.dob ? ` (DOB: ${formatDate(s.dob)})` : ""}`)
        .join("\n")
    : "N/A";

  columns(
    () =>
      card({
        x: M,
        w: HALF,
        labelW: 92,
        title: "Family Background",
        rows: [
          { label: "Mom", value: value(fam.motherName) },
          { label: "Mom's Occupation", value: value(fam.motherOccupation) },
          { label: "Mom's contact info", value: empty(fam.motherContact) ? "N/A" : phone(fam.motherContact) },
          { label: "Dad", value: value(fam.fatherName) },
          { label: "Dad's Occupation", value: value(fam.fatherOccupation) },
          { label: "Dad's contact info", value: empty(fam.fatherContact) ? "N/A" : phone(fam.fatherContact) },
          { label: "Siblings", value: siblingText },
          { label: "Key Influences", value: value(fam.keyInfluences) },
        ],
      }),
    () => {
      ensure(26);
      box(RIGHT_X, y, HALF, 26);
      font("bold", 11);
      doc.text("GPA", RIGHT_X + PAD, y + 17);
      font("bold", 14, NAVY);
      doc.text(value(b.gpa || a.gpa), RIGHT_X + HALF - PAD, y + 18, { align: "right" });
      y += 26 + GAP;
      card({ x: RIGHT_X, w: HALF, title: "Coach Evaluation", rows: [{ value: value(a.coachEvaluation) }] });
      y += GAP;
      card({
        x: RIGHT_X,
        w: HALF,
        labelW: 92,
        title: "Athletic Background",
        rows: [
          { label: "Other sports", value: value(a.otherSports) },
          { label: "Other activities", value: value(a.activities) },
        ],
      });
    },
  );
  y += GAP;

  // ============================================================
  // Character, then other relevant information
  // ============================================================
  pair(
    { title: "Football Character", score: a.footballPiScore, rows: [{ value: value(a.footballDescription) }] },
    { title: "Personal Character", score: a.personalPiScore, rows: [{ value: value(a.personalDescription) }] },
  );
  y += GAP;
  card({ title: "Other Relevant Information", rows: [{ value: value(a.otherInfo) }] });

  // ============================================================
  // Overview: strengths and weaknesses
  // ============================================================
  const bullets = (items, color, none) => {
    const list = (Array.isArray(items) ? items : []).filter((t) => !empty(t));
    return list.length
      ? list.map((t) => ({ value: t, mark: "+", markColor: color }))
      : [{ value: none, empty: true }];
  };
  const strength = { title: "Strength", labelW: 12, stripe: false, rows: bullets(ov.strengths, GOOD, "No strengths listed.") };
  const weakness = { title: "Weakness", labelW: 12, stripe: false, rows: bullets(ov.weaknesses, BAD, "No weaknesses listed.") };

  y += GAP;
  ensure(30 + TITLE_H + LH * 3); // never leave the heading alone at the foot of a page
  font("bold", 16);
  doc.text("Overview", PW / 2, y + 14, { align: "center" });
  y += 24;
  columns(
    () => card({ ...strength, x: M, w: HALF }),
    () => card({ ...weakness, x: RIGHT_X, w: HALF }),
  );

  // ============================================================
  // Watermark and footer on every page
  // ============================================================
  const pages = doc.internal.getNumberOfPages();
  const theta = 38;
  const rad = (theta * Math.PI) / 180;
  const cx = PW / 2;
  const cy = PH / 2 + 10;
  const placeRotated = (text, size, charSpace, offset) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(size);
    const w = doc.getTextWidth(text) + charSpace * (text.length - 1);
    const px = cx + Math.sin(rad) * offset - (Math.cos(rad) * w) / 2;
    const py = cy + Math.cos(rad) * offset + (Math.sin(rad) * w) / 2;
    doc.text(text, px, py, { angle: theta, charSpace });
  };
  const generated = new Date().toLocaleDateString();

  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.saveGraphicsState();
    try {
      doc.setGState(new doc.GState({ opacity: 0.06 }));
    } catch {
      /* very old viewers: skip transparency */
    }
    doc.setTextColor(...NAVY);
    placeRotated("PROSPECT INTEL", 62, 3, -6);
    placeRotated("CONFIDENTIAL", 24, 9, 46);
    doc.restoreGraphicsState();

    font("italic", 8, MUTED);
    doc.text(`Generated on ${generated}`, M, PH - 12);
    doc.text(`Page ${i} of ${pages}`, PW / 2, PH - 12, { align: "center" });
    doc.text("PROSPECT INTEL - CONFIDENTIAL", PW - M, PH - 12, { align: "right" });
  }

  const fileBase = clean(b.name || "Athlete").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_") || "Athlete";
  const filename = `${fileBase}_Profile.pdf`;
  if (save) doc.save(filename);
  return { blob: doc.output("blob"), filename };
};
