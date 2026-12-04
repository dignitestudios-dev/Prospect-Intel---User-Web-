# Backend request: map results list + Excel export

Feature (from the agreed bundle): *"Users can switch from the map to a sortable list that follows the same search criteria and filters, and export all matching results to Excel. The export contains player names, hometowns, states, and high schools where available."*

The map already has the filters. This request adds a **list** and an **export** that use **exactly the same filters**, so the list, the export and the map always agree.

## 1. New endpoint: players list (list view)

Today: `GET /api/nfl-draft/map/locations/:locationKey/players` only returns one place. The list view must show **every player matching the current filters**, so we need a **new endpoint**:

`GET /api/nfl-draft/map/players`

It accepts the same query params as `GET /map` plus sorting and paging (below). The existing per-place endpoint stays as it is.

### Query params (same names and validation as `/map`)

| Param | Notes |
|---|---|
| `yearFrom`, `yearTo` | as today |
| `positions` | comma list, as today |
| `centerLat`, `centerLng`, `radiusMiles` | optional; when present, only players whose hometown is inside the circle (same logic as `/map`, 25/50/100/250) |
| `locationKey` | optional; restrict to one place (keeps the current per-place dialog working) |
| `page`, `limit` | as today (max 100 is fine) |
| **`sortBy`** | new. One of: `player`, `position`, `year`, `round`, `overallPick`, `college`, `highSchool`, `city`, `stateOrProvince` |
| **`sortDir`** | new. `asc` or `desc`. Default `asc` (`year desc, overallPick asc` when `sortBy` is omitted) |

Sorting must be **stable** (add `overallPick`/`_id` as a tie-breaker) so pages never repeat or skip rows. Sorting must be done in the database over the full filtered set, not per page.

Whitelist `sortBy` values (reject anything else with 400) and add indexes where needed.

### Response item: add the missing fields

Current fields: `year, overallPick, round, player, position, positionGroups, college, city, stateOrProvince, country, cityBasis`.

Please add:

- **`highSchool`**: the seed data already has it (`highSchool`, about 6,900 rows). It is **not** the same as `college`; it is currently not returned. `null` when unknown.
- `locationKey` (so a row can be linked to the map point).

Pagination block stays as today (`currentPage, itemsPerPage, totalItems, totalPages`).

## 2. New endpoint: export

`GET /api/nfl-draft/map/players/export`

- **Same filter and sort params** as section 1 (`yearFrom`, `yearTo`, `positions`, `centerLat`, `centerLng`, `radiusMiles`, `sortBy`, `sortDir`). No `page` or `limit`: it exports **all** matching rows.
- Auth: same user token as the map. Rate-limit it (for example 10 per minute per user).
- Response: an `.xlsx` file (`Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="nfl-draft-players-<yyyy-mm-dd>.xlsx"`). Stream it if possible.
- Columns, in this order: **Player, Position, Draft Year, Round, Overall Pick, College, High School, Hometown (city), State/Province, Country**. Empty cell when a value is missing.
- Sorted exactly as requested; the filter and sort used must be identical to the list endpoint.
- Zero matches: still return a valid file with only the header row (or 204; tell us which).
- Escape cell values that start with `=`, `+`, `-` or `@` (spreadsheet formula injection).
- Max rows: the whole dataset is about 7,000 rows, so no hard cap is needed, but please keep a safety limit (for example 20,000).

*(If you prefer, return JSON/CSV and we will build the .xlsx in the browser. We would rather have the server build the file so list and export can never drift apart.)*

## 3. Acceptance checklist

- [ ] List with no filters returns all players, paginated, total matches `/map` summary `players` + unmapped.
- [ ] Same filters on `/map`, the list and the export give the same player count.
- [ ] Radius filter returns only players inside the circle.
- [ ] Every `sortBy` value works in both directions and paging is stable.
- [ ] `highSchool` is in list and export; empty when unknown.
- [ ] Invalid `sortBy`/`sortDir` returns 400 with `{ success:false, message }`.
- [ ] Export opens in Excel with the columns above and no formula injection.
- [ ] Update `FE-INTEGRATION.md` with the new params, fields and endpoint.

## Frontend plan once this is ready

Map / List switch on the Draft map page using the same URL filters, a sortable paginated table calling the list endpoint, and an "Export to Excel" button that downloads from the export endpoint with the current filters and sort.
