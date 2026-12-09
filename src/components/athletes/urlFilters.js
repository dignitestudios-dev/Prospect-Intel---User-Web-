import { GRADE_FILTER_OPTIONS } from "../../ui/grades";
import { GRAD_YEARS, POSITIONS } from "./DiscoverFilters";

/**
 * The Athletes page keeps its search, filters, sort and paging in the address bar, so a refresh,
 * the Back button or a shared link all land on the same results.
 *
 *   ?q=jones&pos=QB&pos=WR&year=2027&football=A&personal=B&college=<id>:<name>
 *    &state=Texas&city=Austin&status=archived&sort=name&dir=desc&page=2&size=25
 *
 * Defaults are left out to keep the link short.
 */

export const PAGE_SIZES = [10, 12, 24, 25, 48, 50, 96, 100];

const POS_BY_LABEL = Object.fromEntries(POSITIONS.map((p) => [p.label, p.value]));
const LABEL_BY_POS = Object.fromEntries(POSITIONS.map((p) => [p.value, p.label]));

export const parseAthleteUrl = (sp) => {
  const size = parseInt(sp.get("size"), 10);
  return {
    search: sp.get("q") || "",
    position: sp.getAll("pos").map((l) => POS_BY_LABEL[l]).filter(Boolean),
    gradYear: sp.getAll("year").filter((y) => GRAD_YEARS.includes(y)),
    football: sp.getAll("football").filter((g) => GRADE_FILTER_OPTIONS.includes(g)),
    personal: sp.getAll("personal").filter((g) => GRADE_FILTER_OPTIONS.includes(g)),
    // A college travels as "<id>:<name>" so its chip can be drawn without another request.
    school: sp
      .getAll("college")
      .map((v) => {
        const i = v.indexOf(":");
        return i > 0 ? { id: v.slice(0, i), name: v.slice(i + 1) || v.slice(0, i) } : v ? { id: v, name: v } : null;
      })
      .filter(Boolean),
    state: sp.get("state") || "",
    city: sp.get("state") ? sp.get("city") || "" : "",
    status: sp.get("status") === "archived" ? "inactive" : "active",
    sortBy: sp.get("sort") || "",
    sortOrder: sp.get("dir") === "desc" ? "desc" : "asc",
    page: Math.max(1, parseInt(sp.get("page"), 10) || 1),
    itemsPerPage: PAGE_SIZES.includes(size) ? size : 10,
  };
};

export const buildAthleteUrl = (s) => {
  const sp = new URLSearchParams();
  if (s.search) sp.set("q", s.search);
  s.position.forEach((v) => sp.append("pos", LABEL_BY_POS[v] || v));
  s.gradYear.forEach((v) => sp.append("year", v));
  s.football.forEach((v) => sp.append("football", v));
  s.personal.forEach((v) => sp.append("personal", v));
  s.school.forEach((c) => sp.append("college", `${c.id}:${c.name}`));
  if (s.state) sp.set("state", s.state);
  if (s.state && s.city) sp.set("city", s.city);
  if (s.status === "inactive") sp.set("status", "archived");
  if (s.sortBy) sp.set("sort", s.sortBy);
  if (s.sortBy && s.sortOrder === "desc") sp.set("dir", "desc");
  if (s.page > 1) sp.set("page", String(s.page));
  if (s.itemsPerPage !== 10) sp.set("size", String(s.itemsPerPage));
  return sp;
};
