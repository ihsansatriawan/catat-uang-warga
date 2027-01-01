Always use Context7 MCP when I need library/API documentation, code generation, setup or configuration steps without me having to explicitly ask.

# Project: catat-uang-warga

Web app for residents to check their IPL (housing fee) payment status for 2026 and 2027.

## Stack
- React 19 + Vite
- Tailwind CSS v4
- lucide-react for icons
- react-router-dom v7 for routing
- No backend — data is static JSON

## Routes
- `/` — HomePage: search by blok + house number, leads to DashboardView
- `/warga/:blok/:nomorRumah` — WargaPage: permalink to a single resident's DashboardView (target of the Share button); falls back to PaymentInfoCard when the house has no transactions yet
- `/leaderboard` — LeaderboardView ("Kondisi IPL"): complex-wide summary + per-house status map, no ranking
- `/broadcast` — BroadcastView: generate WhatsApp broadcast message
- `/pengeluaran` — ExpensesView: expense transparency page with category filtering
- `/kehadiran` — AttendanceView: RSVP form for the Kumpul Warga event (2 Aug 2026), submits to Google Sheet via Apps Script
- `/rekap-kehadiran` — RekapKehadiranView: reads RSVP data back via Apps Script `doGet` (no WhatsApp/email), shows who has/hasn't confirmed
- `/lomba` — LombaView: registration form for the 17 Agustus games; one submit per house, many peserta, writes one row per peserta
- `/rekap-lomba` — RekapLombaView: reads lomba data back via Apps Script `doGet?form=lomba` (no WhatsApp), per-lomba and per-house breakdown

## Key Files
- `src/data/validated.json` — source of truth for all Setoran across years (flat array under `data`, each record has `tahunIpl`, top-level `lastUpdate`)
- `src/data/residents.json` — master registry of all residents (blok, nomorRumah, namaPemilik)
- `src/data/tahun.js` — per-year config: available years, monthly tariff, optional per-house tariff override, excluded houses (`TANPA_TAGIHAN`), default year (WIB)
- `src/data/helpers.js` — data access functions (year-aware)
- `src/hooks/useTahun.js` — `?tahun=` URL param state
- `src/components/TahunSwitcher.jsx` — year selector pill
- `src/data/constants.js` — block colors (BLOCK_COLORS, BLOCK_COLORS_UNSELECTED, BLOCK_BAR_COLORS)
- `src/utils/tracking.js` — Umami analytics wrapper (`trackEvent`)
- `src/components/HomePage.jsx` — search form + result (SearchView + DashboardView combined)
- `src/components/SearchView.jsx` — search form (select blok A–F + house number)
- `src/components/DashboardView.jsx` — payment dashboard per resident (incl. `saldoLebih` overpayment credit + Share button via Web Share API with clipboard fallback)
- `src/components/WargaPage.jsx` — resolves `/warga/:blok/:nomorRumah` to a resident and renders DashboardView
- `src/components/PaymentInfoCard.jsx` / `PaymentInfoModal.jsx` — payment instructions (rekening, konfirmasi form, WA pengurus) shown when a house isn't found
- `src/components/LeaderboardView.jsx` — "Kondisi IPL" page: progress ring, 4 status tiles (also filters), house grid per block (A–F, alphabetical); tapping a house shows name + link to `/warga/:blok/:nomor`
- `src/components/BroadcastView.jsx` — WhatsApp broadcast message generator
- `src/components/ProofModal.jsx` — placeholder modal for proof of transfer
- `src/components/AttendanceView.jsx` — event RSVP form; posts to Google Sheet (`Kehadiran` tab) via Apps Script Web App (`VITE_ATTENDANCE_ENDPOINT`), setup in `docs/attendance-apps-script.md`
- `src/components/RekapKehadiranView.jsx` — reads RSVP data via Apps Script `doGet` (GET, no WhatsApp/email) and shows sudah/belum konfirmasi per block
- `src/data/lomba.js` — lomba config: `LOMBA_EVENT` (date/time/place/deadline), `LOMBA_LIST`, `LOMBA_GROUPS`, `UMUR_GROUPS` + `getUmurGroup()` (age grouping for the recap), deadline helpers
- `src/components/LombaView.jsx` — lomba registration form; posts with `form=lomba` to the **separate** lomba Web App (`VITE_LOMBA_ENDPOINT`), setup in `docs/lomba-apps-script.md`
- `src/components/RekapLombaView.jsx` — lomba recap: peserta per lomba (flat list or grouped by age band via the "Tampilkan" toggle), per rumah, belum daftar, and the pentas seni rundown
- `scripts/convert-validated.js` — converts raw CSV export to `validated.json`
- `scripts/convert-residents.js` — converts resident CSV to `residents.json`
- `src/data/expenses/2026.json`, `src/data/expenses/2027.json` — expense data per Tahun Buku (rutin + insidental, with summary)
- `src/components/ExpensesView.jsx` — expense transparency page (year-aware)
- `scripts/convert-expenses.js` — converts yearly expense CSV to `src/data/expenses/{tahun}.json`

## Helper Functions (`src/data/helpers.js`)
- `getResident(blok, nomorRumah, tahun?)` — single resident for a Tahun IPL (returns `dikecualikan: true` when house has no Tagihan that year)
- `getAllResidents(tahun?)` — all billed residents for a Tahun IPL with payment stats
- `getBlockLeaderboard(tahun?)` — blocks ranked by `collectionPct` using per-house annual targets; used by broadcast
- `getCurrentMonthNumber(tahun?, now?)` — current month (1–12, WIB) relative to a Tahun IPL; 0 before, 12 after
- `getHouseStatus(resident, currentMonth?)` — `lengkap` (12 bln) / `sesuai` (monthsPaid ≥ current month) / `belumSesuai` / `belum`
- `getComplexSummary(tahun?, now?)` — totals, `collectionPct`, `expectedPct`, status counts for the leaderboard page
- `getHousesByBlock(tahun?, now?)` — houses grouped per block (A–F) with `status`, sorted by house number
- `getHouseLeaderboard(blok?, tahun?)` — houses sorted by `completionPct`, optionally filtered by block
- `generateBroadcastMessage(tahun?)` — WhatsApp-formatted IPL report string
- `getAttendanceHouses(blok?)` — house list used by the RSVP/lomba forms
- `getResidentName(blok, nomorRumah)` — owner name lookup from `residents.json`
- `getAvailableBlocks()` — returns `['A','B','C','D','E','F']`
- `getLastUpdated()` — returns `lastUpdate` from `validated.json`
- `formatRupiah(amount)` — formats number as IDR currency
- `getExpenses(tahun?)` — returns parsed `expenses/{tahun}.json` (empty structure if none)
- `getExpenseCategories(tahun?)` — returns unique kategori list from insidental data
- `generateExpenseBroadcastMessage(tahun?)` — WhatsApp-formatted expense report string

## Data Schema (`validated.json`)
Each record in `data[]`:
```json
{
  "timestamp": "2026-01-01T00:00:00+07:00",
  "blok": "A",
  "nomorRumah": "1",
  "namaPemilik": "Name",
  "jumlahPembayaran": 250000,
  "tahunIpl": 2026
}
```
`tahunIpl` is the Tahun IPL (tagihan) column from Validated; `timestamp` is Tahun Buku (kas).
Fields `email` and `buktiTransfer` are intentionally excluded from the public JSON.

## Scripts
```bash
npm run dev               # start dev server
npm run build             # production build
npm run convert:validated           # convert raw_data/Validated.csv → src/data/validated.json
npm run convert:residents           # convert resident CSV → src/data/residents.json
npm run convert:expenses -- 2027   # convert raw_data/Transaksi 2027.csv → src/data/expenses/2027.json
```

## Constants
- Per-year config in `src/data/tahun.js`: monthly IPL default Rp 250,000, annual target 12 months
- B-1 is excluded from Tagihan (rumah sengketa) for 2026 & 2027 (`TANPA_TAGIHAN`); C-10 remains billed
- Blocks: A, B, C, D, E, F (up to 15 houses each)

## Block Ranking Logic
Blocks are ranked by **collection percentage** (`collectionPct`): ratio of total payments collected to total expected (sum of per-house annual targets), capped at 100%. This rewards partial payments — a block where many residents pay partially ranks higher than one where only a few pay in full.

## Analytics
Umami analytics via `src/utils/tracking.js`. Call `trackEvent(name, data)` — no-ops if `window.umami` is undefined.

## Apps Script — two separate spreadsheets
An Apps Script project can only define one `doPost` and one `doGet`, so the two
forms live in **separate spreadsheets with separate Apps Script projects and
separate Web App URLs**. Never paste one script into the other's project — the
second `doPost` silently overwrites the first.

| Spreadsheet | Script | Tabs | Env var |
| --- | --- | --- | --- |
| IPL | `scripts/google-apps-script/Code.gs` | Raw Data, Validated, Transaksi 2026, Transaksi 2027, Kehadiran | `VITE_ATTENDANCE_ENDPOINT` |
| Lomba | `scripts/google-apps-script/Lomba.gs` | Lomba (auto-created) | `VITE_LOMBA_ENDPOINT` |

`VITE_LOMBA_ENDPOINT` has **no fallback** — if unset the lomba form refuses to
submit, so data can never land in the wrong spreadsheet. Sheet writes are
positional: `LOMBA_KEYS` in `Lomba.gs` must stay in the same order as
`LOMBA_LIST` in `src/data/lomba.js`.

## Notes
- `raw_data/` is gitignored — contains the original CSV with sensitive fields
- Dev without `.env.local`: `index.html` keeps the literal `%VITE_UMAMI_SCRIPT_URL%`
  placeholder, which makes the Vite dev server return 500 (`URI malformed`) and
  show an error overlay. Copy `.env.example` to `.env.local` before `npm run dev`.
- ProofModal shows a static placeholder; it does not display actual transfer images
- Deployed at: https://ipl-talago.netlify.app
