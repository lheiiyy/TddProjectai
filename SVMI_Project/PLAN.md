# SVMI — Fix & Improve Plan

Last updated: 2026-12-21 · Working branch: `svmi/v35-admin-idle-loading`

**🚀 LIVE = version 35 (2026-12-21)** — same Web App URL; reports read the visit tables.
v35 = Admin Configuration right pane shows a pick-an-item prompt instead of an idle "Loading…"
spinner · v34 = Executive Summary leaderboard follows the Admin visitor roster · v33 = KPI tab fix
(blank roster row no longer breaks "Loading…"), removed-visitor history kept, KPI on the business
calendar · v32 = F9 business calendar (P#W#) + F10 colour pills · v31 = F8 edit/void · v30 = past
years in reports (🐞 F7) · v29 = Input Portal weekly history (🐞 F5) · v28 = System Tools +
Audit/Snapshots/Identity (🐞 F3 + F4) · v27 = D.4 Store Health live by Store ID · v26 = Store
Insights speed · v25 = 🐞 F1 + F2.
Rollback sources: `live-backup-20261221-pre-v35/` (= v34), `live-backup-20261221-pre-v34/` (= v33),
`live-backup-20261123-pre-v33/` (= v32), `live-backup-20261123-pre-v32/` (= v31),
`live-backup-20261123-pre-v31/` (= v30), `live-backup-20261007-pre-v30/` (= v29), `-pre-v29/` (= v28),
`live-backup-20261006-pre-v28/` (= v27).
**Next:** D.5 (Executive Summary / KPI by Store ID beyond the leaderboard), Phase E. `admin_listAllStores`
speed (see "v35" section below) is measured but deliberately not fixed yet.
Rule for now: **functionality first.** Security is parked (except admin access).
Live backups (`live-backup-*`) are the safe fallback — never edited.

## Important: source of truth

`main`'s `Apps Script/` was **older than live**. This branch rebuilt
`Apps Script/` from `live-backup-20260930-pre-secfix/` (latest live backup,
incl. identity/MFA, MASTER_LOG Executive Summary, nav-perf fix) and applied
the changes below on top. `.clasp.json` now targets the **test copy**
(`1UU582…`) — it previously pointed at the **live** script (`1QHH…`).

D-039 (CONFIG_AUDIT writer made private), deployed to live after that
backup from `claude/svmi-reports-source-of-truth`, is now ported in too.
Code compared against that branch: the only differences are this plan's
changes (#5, #6, #7, #9) plus `appsscript.json`.

**Manifest:** keep live's. Before pushing, copy `appsscript.json` from a fresh
`clasp pull` of live over ours (records disagree on which setting live has).

## 🔴 Fix

| # | Item | Status |
|---|------|--------|
| 1 | Compliance rule not switching after store category change | ✅ Test bug (UTC "today" + expired dates); app logic correct |
| 2 | Visitor config rollback crash | ✅ Same stale-date test bug |
| 3 | Wrong effective date in audit / migration | ✅ Test compared in UTC; data correct |
| 4 | "Visits This Month" table empty | ✅ Demo data had no visits early in month; test updated for live `{resolved, unmapped}` shape |
| 5 | Admin access | ✅ Code: added admin guard to `rebuildMasterLogHeaders`, `rebuildSettingsHeaders`, `regenerateReportSheet`. ⏳ **Verify on test copy** (see below) |

## 🟡 Improve

| # | Item | Status |
|---|------|--------|
| 6 | Reports Executive Summary from MASTER_LOG | ✅ Already on live (D-036/D-037). Added test (31 checks). Fixed leaderboard double-count when a name repeats in one row (`ANN\|ANN`) |
| 7 | Measure load speed on real data | 🟡 Timing logs added to 8 server functions — read `[SVMI PERF]` lines in Apps Script → Executions |
| 8 | Deployment setting mismatch | ✅ Docs now match live (`USER_DEPLOYING` + `ANYONE_ANONYMOUS`); manifest unchanged |
| 9 | Escaping in portal | ✅ Load-error message escaped; visitor colors sanitized |
| 10 | Project status doc | ✅ This file |

## 🔵 Round 2 (from live check, 2026-10-03) — deployed in v13

| # | Item | Status |
|---|------|--------|
| 11 | Visited By: type + Enter does nothing (phones) | ✅ `keyup` fallback for Android keyboards that send Enter as keyCode 229; Enter also works if the list was closed. Applied to Store, Visitor, Purpose, Store Insights search |
| 12 | Executive Summary slow (`[SVMI PERF] 5108 ms`) | ✅ MASTER_LOG read 3× → 1×; purpose check read PURPOSES+KPI+RISK config per purpose → 1 PURPOSES read. Same results. Re-measure after deploy |

## 🐞 Bug & fix plan (from Leo's live check, 2026-10-05)

Leo's report: Store Insights / Unvisited / other reports are slow (did the table switch cause it?); reports can't go
back to past years; no way to edit/delete a wrong visit record; Unvisited tier pills can't be combined; Input Portal
date picker doesn't open (typing only) and Enter on the date jumps past Visited By; Admin → Configuration "add new
store" sits on loading/"Saving…"; existing records need an admin-only ✏️ edit option; review **all** Admin areas
(Configuration, Tools, Audit) for issues; add a **weekly history (Monday–Sunday)** to the Input Portal.

Order = biggest breakage first, one deploy per batch, same routine (tests → `-pre-vNN` backup → live → Leo checks →
PR → Leo merges). D.4/D.5 wait until these are done (functionality first).
C = confirmed by reading the code · S = suspected, confirm on live.

### Root cause shared by many admin screens

Apps Script cannot send a `Date` back to the page: if a server result contains one, the page receives **nothing**
(`null`). Several admin functions return raw dates from the sheets, so their screens spin forever, show "nothing
found", or report failure after a success. Fix once: every server result that goes to the page carries dates as text
(`yyyy-MM-dd` / `yyyy-MM-dd HH:mm`, Asia/Manila), plus a test that scans every page-facing result for Date objects.

### F0 — Measure before fixing speed (Leo, no deploy)

- Apps Script → **Executions** shows `[SVMI PERF] sl_getStoreData`, `sl_getComplianceGaps`, `sl_getVisitedThisMonth`,
  `sl_getStoreList`, `getStoreHealthReport` … in ms. Open each slow screen twice and note the ms; then System Tools →
  Report Source → **↩ Use MASTER_LOG**, repeat, then switch back (**▶ Use visit tables**). That answers "did the
  database change cause it" with numbers.
- Executions → the `store_create` run from the stuck add-store: finished / failed / timed out? CONFIG_STORES: was the
  store added anyway? (Then don't add it again — a retry creates a second Store ID.)
- MASTER_LOG_FIXES: any row with RowNum 2–13? (see F2.4 — the leaderboard)

**F0 result (Leo, live v24, 2026-10-05 12:32) — the visit tables are FASTER, not the cause:**

| Report | Visit tables | MASTER_LOG |
|---|---|---|
| Visited This Month (`sl_getVisitedThisMonth`) | 3.4 s | 7.0 s |
| Unvisited / NAC (`sl_getComplianceGaps`) | 4.9 s | 8.6 s |
| Store Health / KPI 2026 / Executive Summary | 1.9 / 4.3 / 4.3 s | 1.7 / 4.5 / 5.3 s (not switch-dependent) |

Even trivial calls take ~1.5–3 s (`sl_isAdmin` 2.2 s, `getAvailableReportingYears` 3.2 s, `admin_getAreaSchema` 1.6 s),
and the page fires several at once — that per-call overhead is a big share of the wait. F6 adds fewer round-trips.
Store Insights (`sl_getStoreData`) not measured yet. Switch was left on MASTER_LOG after the test — set it back to tables.
The stuck "add new store" **did save** (Leo, 2026-10-05) — the save worked, the screen after it didn't (F2.1).

### F1 — Input Portal + Unvisited filter → v25

| # | Bug | Cause (C) | Fix |
|---|-----|-----------|-----|
| F1.1 | 📅 date picker doesn't open; typing only | `openDatePicker()` calls `showPicker()`; browsers refuse it for date inputs inside a cross-origin iframe (every Apps Script web app); the fallback `click()` on a hidden `pointer-events:none` input does nothing | Real (transparent) date input placed **over the 📅 button**, so the user's own tap opens the calendar. Typing stays |
| F1.2 | Enter on Date Visited skips Visited By → Purpose | The date field's Enter keydown moves focus to Visited By; the **same** Enter's keyup then fires there (`comboKeyUp`, the Android fallback), sees an empty box, advances again | Keyup fallback only acts on an Enter whose keydown happened in the same field; Enter on an empty Visited By with no visitor chosen stays put |
| F1.3 | Unvisited: can't combine Monthly+Quarterly / Monthly+Semi | Pills are single-select, though the Required column filter already takes several values | Pills become on/off toggles on that same filter; "All Stores" clears; KPI cards/count follow |

### F2 — Admin → Configuration → v25 (with F1)

| # | Sev | Issue | Fix |
|---|-----|-------|-----|
| F2.1 | High (C) | **Store list, store detail/history and the refresh after a save return Dates** (`admin_listAllStores`, `admin_getConfigEntityDetail`, `admin_getRiskDetail`) → page gets null → spinner forever. Most likely why "add new store" looks stuck | Dates as text (root cause above); `if (!r)` guards with a real message |
| F2.2 | High (C) | Every store/visitor save, activate/deactivate and rollback runs a **full Store Health rebuild inside the save**; that rebuild re-reads CONFIG_PURPOSES + CONFIG_RISK ~9× **per store** (thousands of reads) → minutes / 6-min timeout | Save returns after CONFIG + SETTINGS are written; Store Health refreshed once afterwards (L4); risk weights/thresholds read once per rebuild |
| F2.3 | High (C) | A timed-out save is half-done (store written, Store Health sheet already cleared); **retry creates a duplicate store** — no name+brand check on create; both share one SETTINGS row | Reject a duplicate name+brand among current stores; build Store Health rows before clearing the sheet |
| F2.4 | High (C) | **Store Name Matching can overwrite Leo's leaderboard in MASTER_LOG I2:I13** — rows 2–13 have names (not Store IDs) in column I, so any map/merge/rename touching those visits writes a Store ID there. Old values are in MASTER_LOG_FIXES, so recoverable | Never write column I for rows 2–13 (those visits keep their Store ID in the tables only); restore from MASTER_LOG_FIXES if F0 finds hits |
| F2.5 | Med (C) | Editing a store jumps to a blank "Create New Store" form (looks lost → invites a duplicate) | Stay on the edited store |
| F2.6 | Med (C) | Editing an **inactive** store silently reactivates it (Status field starts blank = ACTIVE) | Edit form pre-filled from the current version; server keeps fields not changed |
| F2.7 | Med (C) | Activate / deactivate / rollback / status buttons have no loading state or double-click guard | Same `withButtonLoading` as Save |
| F2.8 | Med (C) | Store list reads CONFIG_STORES once **per store** | One read (`cfg_resolveAllAsOf`) |
| F2.9 | Med (C) | Brand dropdown only offers brands already in SETTINGS; brands/regions/categories hard-coded (`APPROVED_*`) — a new brand (e.g. first KOOBIDEH store) or region can't be added | Lists come from config (new Brands/Regions list in Admin); hard-coded lists only as fallback |
| F2.10 | Med (C) | A store with a **future** effective date never reaches SETTINGS (sync checks today only) → never in Store Health / Unvisited | Daily sync of stores whose version starts today |
| F2.11 | Low (C) | "Today" comes from the phone/PC clock, server uses Asia/Manila → today can count as "backdated" | Today from the server |
| F2.12 | Low (C) | Store dropdowns stay empty if their load fails (error swallowed) → "Missing Brand" | Show the error + retry |
| F2.13 | Low (S) | No lock on admin saves — two saves at once can write the same SETTINGS row | `LockService` around create + mirror |
| F2.14 | Low (C) | Visitors: Entity ID and Visitor Name can differ | Fill one from the other |
| F2.15 | — | Leo: ✏️ beside every existing record, admin only | ✏️ on each row of the store/visitor/purpose lists opens the pre-filled edit form (adds a new version, as now) |

**v25 — built 2026-10-06 (branch `svmi/v25-fixes`), not yet deployed.** Done:
F1.1 📅 date input on the icon · F1.2 Enter stops at Visited By (+ stays there while no visitor is picked) ·
F1.3 combinable pills · F2.1 dates as text: `svmiPlain_` + `<fn>_raw_` / page wrapper for the admin store list/detail,
risk detail, purposes, audit log, all Report Snapshot reads/finalize/supersede, getCurrentUser, pending registrations,
user detail, identity audit (also covers F4.1–F4.4) · F2.2 Store Health / KPI rebuild **queued** (one-off trigger ~1 min
later, `triggerQueuedRebuilds`, server token; inline only if triggers are unavailable) — decision L4 taken as the
recommended "background" · F2.3 no second **open** store with the same name + brand · F2.4 column I written only where
blank or already a Store ID · F2.5 stay on the edited record · F2.6 edit form pre-filled (inactive stays inactive; a brand
missing from the list is kept) · F2.7 one admin action at a time · F2.8 store list and name lookup read CONFIG_STORES once ·
F2.12 Brand/Region/Category load error shown · F2.15 ✏️ on every record row · F3.1 tool runner: no double run, empty reply
ends as an error.
**Found while testing (fixed in v25):** Store Name Matching's "MASTER_LOG changed" guard compared raw column I text
(the leaderboard names in rows 2–13) with the Store ID it had read, so any merge/map touching rows 2–13 aborted with
"MASTER_LOG changed while this ran — press Find again" after the CONFIG part was already saved.
Not in v25: F2.9 (brand/region lists from config), F2.10, F2.11, F2.13, F2.14 → with F3/F4.

**v26 (Store Insights speed) — built 2026-10-06 (branch `svmi/v26-insights-speed`), on top of v25.** Leo (2026-10-06):
"searching a store and loading its details takes very long". Cause (C): every Store Insights lookup scores the health
of **every** store to show one, and each store re-read CONFIG_PURPOSES / CONFIG_RISK for its 4 purpose weights and the
tier thresholds — measured 621 config sheet reads for 65 stores (~9.5 per store; ~5,800 on live's ~600 stores) per lookup.
The same pass runs in every Store Health rebuild. Fix: each config answer is read once per scoring pass
(`_sl_riskMemo_`, pass-scoped, so a config change is seen by the next pass) — reads no longer grow with store count,
scores identical. Search: shows "⏳ Loading the store list…" until the list arrives and then fills in by itself (it
used to look like "no match"). Remaining cost per lookup (F6 / D.4): MASTER_LOG + SETTINGS reads for the health score.
**v27 — D.4 Store Health by Store ID** (same branch/PR #24; v26 was deployed with the speed fix only — its backup commit came first) (Leo 2026-10-06: "Store Health details don't match — last visit and
counts"). Cause (C): Store Health was a sheet snapshot from the last rebuild (6 AM daily / after admin saves), computed
from MASTER_LOG by store name, while Store Insights / Visited / Unvisited read the visit tables live by Store ID — so
old spellings, merged stores and same-name-other-brand visits landed on different rows, and anything logged since the
last rebuild was missing. Now, with reports on the tables: the Reports tab's Store Health is computed **live** from the
tables by Store ID (open stores in CONFIG_STORES; counts are this year, as before — the header says so), the STORE
HEALTH sheet is rebuilt from the same rows, and Store Insights' health score is that store's Store Health row (no
MASTER_LOG read any more). Compare Reports gained a Store Health section (rows marked Health).
The old v26 (Tools + Audit) becomes v28, and the rest shift by two.

**v28 — F3 + F4 built 2026-10-06 (branch `svmi/v28-tools-audit`, on top of PR #24), not yet deployed.** Done:
F3.2 Data Sheet Headers: SETTINGS G1/I1 = ADMIN EMAILS / GUEST PASSWORD, normal widths (were blanked + 20 px); card text
corrected · F3.3 Validate MASTER_LOG: one config lookup per purpose (was per row), new UNKNOWN_STORE_ID check on column I
(STR- text only) · F3.4 Store Health / Store Master Insight sheets formatted in a few batched calls (were ~5 per row) ·
F3.5 Store Health rebuild: one at a time (5-min cache marker — not the script lock, which Store Name Matching already
holds), rows computed before the sheet is cleared · F3.7 card texts (Store Master Insight / Store Health / Executive
Summary sheets); Report Source card shows "Now: reports read …"; every button on an admin card follows the admin gate ·
F3.8 `buildRiskEngineSheet_` private, `store_recordUnmapped` admin-only · F4.5 `handleExternalIdentityDisabled_` private ·
F4.6 snapshot Executive Summary for the snapshot's own year · F4.7 snapshot store rows from the same source as the
Reports tab (tables by Store ID) · F4.8 identity admin allowed for the admin list (`sl_isAdmin`), actor recorded as
`ADMIN:<email>` when no identity is linked · F4.9 SYSTEM audit rows: Report Source switch, Rebuild Visit Tables,
Store Name Matching changes (visit submissions stay in MASTER_LOG, not duplicated) · F4.10 View Draft no longer rewrites
the EXECUTIVE SUMMARY sheet; Finalize / Supersede / Regenerate / identity actions can't be sent twice, empty reply =
error · F4.11 audit log + snapshot reads admin-only.
Not done: F3.6 (Migrate Legacy SETTINGS stays visible), F2.9 brand/region lists from config, F2.10/F2.11/F2.13/F2.14,
F4.12 / L7 (deployment setting — Leo's decision).

### F3 — Admin → System Tools → v26

| # | Sev | Issue | Fix |
|---|-----|-------|-----|
| F3.1 | Med (C) | Tool runner: button stays clickable while running (double runs → two rebuilds clearing the same sheet); a null result leaves "⏳ Running…" forever | Disable until done; null guard |
| F3.2 | Med (C) | **Data Sheet Headers** blanks SETTINGS G1/I1 (ADMIN_EMAILS / GUEST_PASSWORD headers), shrinks those columns to 20 px (hides them), rewrites D2:D, and relabels MASTER_LOG I1 — card says "Data rows untouched" | Remove the SETTINGS part; hide the tool (retire with Phase E) |
| F3.3 | Med (S) | Validate MASTER_LOG: ~3 config reads per row → can time out; never checks Store ID | Read once; add Store ID check |
| F3.4 | Med (S) | Store Health / Store Master Insight format each row separately (~5k calls) → slow | One batched format call |
| F3.5 | Med (S) | Store Health rebuild has no lock; reports read during a rebuild see an empty sheet | Lock + write-then-swap |
| F3.6 | Low (S) | Migrate Legacy SETTINGS: no lock, can recreate a renamed store | Hide (C.1 is done) |
| F3.7 | Low (C) | Card texts out of date (Store Master Insight, Executive Summary sheet, KPI source); Report Source card doesn't show the current source | Update texts; show "Reports now read: …" on the card |
| F3.8 | Low (C) | Some callable functions skip the admin check: `buildRiskEngineSheet` (wipes STORE HEALTH), `store_recordUnmapped`, `_cfg_ensureSheet`, `_cfg_ensureAuditSheet` | Make them private (trailing `_`) or add `sl_isAdmin()` |

Verdicts: OK — Rebuild/Check Visit Tables, Compare Reports, Report Source, KPI 2026. Fix — Store Health, Validate,
Store Name Matching (F2.4). Retire later (Phase E) — Store Master Insight, Executive Summary sheet, Migrate Legacy
SETTINGS, Data Sheet Headers.

### F4 — Admin → Audit, Report Snapshots, Identity → v26 (with F3)

| # | Sev | Issue | Fix |
|---|-----|-------|-----|
| F4.1 | High (C) | **Audit log always looks empty** — rows carry Dates → page gets null → "No audit entries match" | Dates as text; filter + newest-first + cap (~500) on the server |
| F4.2 | High (C) | **Finalize Report succeeds but says "Finalization failed"**; retry → "already finalized" | Dates as text |
| F4.3 | High (C) | Snapshot list / snapshot detail / View Draft show nothing (Dates) | Dates as text |
| F4.4 | High (C) | Identity screens hang (Account panel, pending registrations, user detail — Dates) | Dates as text + null guards |
| F4.5 | High (C) | `handleExternalIdentityDisabled` can be called from any browser and can disable an account — no permission check | Make it private |
| F4.6 | Med (C) | Snapshot of a past year freezes the **latest** year's Executive Summary | Pass the year |
| F4.7 | Med (C) | Snapshots mix sources (store risk from MASTER_LOG by name, gaps from the tables) | Same source as the Reports tab (fits F6/F7) |
| F4.8 | Med (C) | Identity admin can never work for Leo: it needs an identity-ADMIN account and nothing creates the first one | Admin list (`sl_isAdmin`) counts as identity admin, or a one-time "make me identity admin" |
| F4.9 | Med (C) | Not audited at all: visit submissions, Store Name Matching MASTER_LOG rewrites, merges, Rebuild Visit Tables, report-source switch; IDENTITY_AUDIT has no viewer | One audit row per such action (SYSTEM area); edits/voids from F8 audited too |
| F4.10 | Low (C) | View Draft rewrites the shared EXECUTIVE SUMMARY sheet (screen says "never persisted"); finalize/supersede/approve have no loading guard | Draft computed in memory; button guards |
| F4.11 | Low (C) | Read functions without admin check: audit log, snapshot list/detail, draft | Add `sl_isAdmin()` |
| F4.12 | Note (C) | The web app runs as the deployer with anonymous access, so only the deployer's account is recognised (admin, identity, "who" in audit is blank for others) | Leo's decision L7 — stays as is until then |

### F5 — Input Portal weekly history (new) → v27

Leo (2026-10-05): a history list in the Input Portal covering **one week, Monday to Sunday**.
- "This week" panel under the form: Mon–Sun of the current week (Asia/Manila), newest first — date visited, store +
  brand, visitors, purpose, remarks. Count per day + week total.
- ◀ / ▶ to look at the previous week(s) — or this week only (L6b).
- Filter by visitor (pick your own name — the app can't tell who is typing, see F4.12).
- New submissions appear in the list right away (the queue already knows them).
- Admins see ✏️ / 🗑 on each row (F8); others read-only.
- Read from STORE_VISITS by Store ID (one week only → fast).

**v29 — F5 built 2026-10-07 (branch `svmi/v29-week-history`).** Leo's decisions (2026-10-07): L6a **by submission
date** (MASTER_LOG timestamp = Recorded At in STORE_VISITS); L6b **◀ ▶ to earlier weeks** allowed. Input Portal, under
the Submission Queue: "Submitted this week" — Mon–Sun (Asia/Manila), count per day (today outlined), filter by visitor,
rows grouped by submission day, newest first, each with store + brand (CONFIG_STORES), purpose, visitors, **date visited**
and submission time, remarks. ▶ stops at the current week. Loads when the Input tab is first opened and once again
~1.5 s after submissions. `portal_getWeekHistory(anyDate)` (read-only, dates as text). ✏️/🗑 per row comes with F8.

### F6 — Speed → v28

After F0's numbers:
1. Reports on the tables stop reading MASTER_LOG (year from the tables or sent by the page); CONFIG_STORES read once.
2. Short cache (CacheService, minutes) of loaded visits + store lookup; cleared on submit, edit/void, Rebuild Visit
   Tables, store config change.
3. Store Insights health for **one** store from the tables (D.4's first piece, pulled forward); risk config read once.
4. Store Insights store list loaded once per session.
5. Fewer round-trips: one combined call on page/tab open instead of several small ones (each costs ~1.5–3 s).
Target: each report under ~3 s on live data; before/after ms in `TESTING_LOG.md`.

### F7 — Past years in reports → v29

Today only Executive Summary has a Year; Visited / Unvisited send just a month; Store Insights is all-time; Store
Health and KPI 2026 have no year. Side bug (C): in January before any visit, "Current Month" = January of **last** year.
- Year dropdown (years with visits, from STORE_VISITS) beside Month for Visited, Unvisited, Store Insights ("All years"
  default), Store Health; KPI 2026 per L3. "Current Month" always = the real current month/year. Snapshots use it (F4.6).

**v30 — F7 built 2026-10-07 (branch `svmi/v30-past-years`).** Done: one year list (`sl_getReportYears` — years with
visits from STORE_VISITS' date column, plus this calendar year; replaces the MASTER_LOG read) fills a Year dropdown on
Reports (now for Executive Summary, KPI **and** Store Health), Visited This Month and Unvisited. The page always sends
month + year. "Current Month" = this month of THIS year (side bug fixed — it used to take the latest year with data);
picking a past year with "Current Month" shows its December. A month still in progress is evaluated as of now (not its
future last day). Store Health for a past year is scored as of Dec 31 of that year (later visits not counted; header says
so). KPI: L3 taken as "year dropdown" — tab renamed "KPI"; a year without its "KPI <year>" sheet is built when an admin
opens it, others get a clear message. Store Insights stays all-time (its visit list already spans years).
F6 left: short cache of the visit tables and one combined page-start call — not done (measured gain small; v26 removed the
big cost).

### F8 — Edit / void visit records, admin only → v30

Leo: existing records editable, ✏️ beside each record, **admin only**.
- ✏️ / 🗑 beside each visit in the weekly history (F5), Store Insights' full visit list, and an admin **Visit Records**
  list (filter by store / date / visitor). Hidden from non-admins; every server function re-checks `sl_isAdmin()`.
- Edit: date, store (Store ID picker), visitors, purpose, remarks → saves to the MASTER_LOG row; old/new values + who +
  when + reason go to a new **VISIT_CORRECTIONS** sheet (and the audit, F4.9); the visit is replaced in STORE_VISITS /
  STORE_VISIT_VISITORS (its Visit ID changes, since IDs come from the row's content — same step).
- Delete = **void**: gone from every report, row stays in MASTER_LOG, listed in VISIT_CORRECTIONS, restorable.
  (Removing MASTER_LOG rows shifts row numbers.)
- Duplicate check on edit; Rebuild Visit Tables re-applies voids; Check Visit Tables lists voided visits separately.
- Never touches MASTER_LOG rows 2–13 column I (leaderboard).

**v31 — F8 built 2026-10-07 (branch `svmi/v31-visit-edit`, on top of v30).** Leo's decisions (2026-10-07): **L1 void**
(restorable), **L2 a reason on every change**. New file `SVMKPI_VISIT_EDIT.gs`, new sheet **VISIT_CORRECTIONS**
(Correction ID, At, By, Action EDIT/VOID/RESTORE, MASTER_LOG Row, Reason, Before A:I, After A:I, Refers To).
- **Edit** (✏️ on each row of "Submitted this week", admins only): date visited, store (Store ID picker), visitors,
  purpose, remarks → MASTER_LOG B:I rewritten in place (submission timestamp in A never changes; column I only where it
  is blank or a Store ID); that visit replaced in the visit tables.
- **Void** (🗑): the whole MASTER_LOG row moves into VISIT_CORRECTIONS and is deleted from MASTER_LOG and the visit tables
  (Source Rows below shifted) — so it is gone from **every** report, incl. the KPI sheet formulas and the duplicate check.
  Design change vs. the first plan ("row stays in MASTER_LOG"): keeping the row would have needed every MASTER_LOG reader
  and the KPI formulas to skip it.
- **Restore** (↩ in "voided visits"): the row goes back at the end of MASTER_LOG, same values and timestamp (same Visit ID).
- Safety: admin check + reason on every server call; the page sends the row's timestamp and nothing is changed if that
  row is no longer that visit; same script lock as submissions; MASTER_LOG rows 2–13 (leaderboard in I2:J13) can be
  edited but not voided. Every action also writes a SYSTEM audit row (VISIT / EDIT|VOID|RESTORE).
- Not yet: ✏️ in Store Insights' visit list (weekly history ◀ ▶ reaches any week).
- Added 2026-11-23 before deploy: the Unvisited tab ignores an older reply that arrives after a newer one (ticking two
  brands quickly could paint the first, stale result). Same guard in the demo page; it made `portal-ui` flaky.

### F9 — Business calendar (P#W#) → v32 · BUILT 2026-11-23 (Leo, 2026-11-23)
Rule (Leo): **W1 = Jan 1 up to the first Sunday**; after that every week is **Monday–Sunday** (Jan 4–10, 2027 = W2).
**P = every 4 weeks** (P1 = W1–W4, P2 = W5–W8 … P13 = W49–W52).
- A year never borrows days from the next year: the last week stops on Dec 31. So almost every year has a short
  **W53** (2026: Dec 28–31; 2027: Dec 27–31) → proposed **P13 = W49–W53** (P13 can be 5 weeks).
- Examples — 2026: W1 Jan 1–4 (Thu–Sun), W2 Jan 5–11, today Nov 23 = W48. 2027: W1 Jan 1–3 (Fri–Sun), W2 Jan 4–10.
- Label: **P1W2** = period 1, week 2 *of that period* — W restarts 1–4 each period (Leo 2026-11-23: "w1-w4 then repeat").
  W53 in P13 and the Unvisited/brand-colour proposals below taken as defaults (Leo answered only the label question).
- Code: one helper in `SVMKPI_CALENDAR.gs` — `cal_businessWeek_(date)` → year, yearWeek, period, weekInPeriod, label,
  start, end — used by everything below; the page uses the same rule (a copy tested against the server version).
- **Weekly History header**: "P12W4 · Nov 23–29, 2026". The year-end week splits at Dec 31/Jan 1 (◀ ▶ still work).
- **Report filters**: a Period (P1–P13) and Week picker beside Year/Month on Visited and Store Insights' visit list
  (and the Store Health "visits" counts). **Unvisited stays by month/quarter/semester** — its rules are calendar
  months; it only shows the P#W# of each store's last visit. ⚠ Leo to confirm.
- **MASTER_LOG**: new column **K "BUSINESS WEEK"** (I–J stay Leo's leaderboard), written on every submit / edit /
  restore; an Admin Tool "Fill business weeks" fills the old rows once. Visit tables get the same field.
- **Export / KPI**: the portal has no file exports; the KPI sheet gets a "visits per period P1–P13" block per visitor
  (cols 93–105, after YTD) on its next build.
- **Built in v32:** `cal_businessWeek_` / `cal_businessRange_`; Weekly History header + business-week bounds (year-end
  week split at Dec 31/Jan 1); MASTER_LOG K on submit / edit / restore, and **Rebuild Visit Tables fills K for every
  row** (run it once after the deploy); Visited "By month / P1–P13 / P#W1–W4(5)" picker; KPI P1–P13 block.
- **Not yet:** the period picker on Store Insights' own visit list and Store Health counts; P#W# of the last visit on
  Unvisited; a Business Week field in the visit tables (K is enough for now).

### F10 — Colour pills on store names and brands → v32 · BUILT 2026-11-23 (Leo, 2026-11-23)
Same pills as the Unvisited "Required" column (screenshot): **Monthly** blue, **Quarterly** orange, **Semi-Annual**
violet — from the store's Category (NCR / Near Provincial → Monthly, Far → Quarterly, Flight → Semi-Annual; no
category → no pill). **Brands get their own colour pill too** (proposed: Angel's Pizza red, Figaro green, APEX
amber, Tien Ma's teal, Koobideh brown — ⚠ Leo to confirm/replace with brand colours).
- Where: Store Insights (search list + details), Weekly History rows, Input Portal store dropdown, and every report
  table (Visited, Unvisited, Store Health, Executive Summary, KPI view in the portal).
- Code (built): `storeNameHtml()` / `brandPill()` in the page; cadence from the store list the page already loads
  (by Store ID, else name + brand) — no server change. Brand colours are CSS (`.bp-ANGELSPIZZA` …); an unknown brand
  gets a grey pill. Applied to: Unvisited, Visited, Store Health, Executive Summary (brand table + detail), Weekly
  History, both store dropdowns, the store profile banner.
- Tests: pill class per category/brand, no pill without a category, dropdown still keyboard-usable.

### v33 — KPI tab stuck on "Loading…" (Leo, 2026-11-23, after v32 went live)
Cause: KPI 2026 row 9 has a blank name (a roster name cleared in SETTINGS!F after the sheet was built). The report
reader stopped at the first blank name, so it never reached TEAM TOTAL; the page then failed on the missing total
and stayed on "Loading…". Old bug, not from v32. Fix: blank rows are skipped (scan ends at TEAM TOTAL or after 3 blank
rows); the page renders without a missing row instead of failing. Test: `kpi-roster-history.test.js` (+2).
The blank row was **JOSH**, removed from the roster in the web app (SETTINGS!F5 cleared) — his KPI row pointed at
that cell, so his name and every count went to 0. Leo (2026-11-23): a removed visitor's visits must still count in the
year's KPI. Fix: KPI name/count formulas (weekly, P1–P13) and the Executive Summary leaderboard now read
`IF(TRIM(SETTINGS!Fn)="","<name at build time>",TRIM(SETTINGS!Fn))` — a rename still shows live, a removal keeps the
history. Existing sheets: run **Rebuild KPI** once after deploy (JOSH comes back as a history row). Tests: +2 in
`kpi-roster-history.test.js`, `roster-auto-refresh.test.js` mock updated.
**KPI on the business calendar (Leo 2026-11-23: "YES SUNDIN ANG BAGONG BUSINESS CALENDAR", "MONDAY TILL SUNDAY"):**
- KPI tab: the old "P{month}W{n}" weekly table (Sun–Sat) is replaced by **Visits per Period P1–P13** and **Weekly
  Summary P#W#** (P1–P13 × W1–W4, P13 with W5, a TOT per period), counted from the visit tables
  (`svd_kpiBusinessWeeks_`): sheet's visitor order first, then anyone else with visits that year (removed visitors
  included). Monthly Totals / Q1–Q4 / YTD still come from the KPI sheet.
- KPI sheet: the month blocks' W1–W5 are now **Mon–Sun** (W1 = day 1 → first Sunday); takes effect on Rebuild KPI.
- Tests: `v32-calendar-colors.test.js` +12.
Leo confirmed the v32 business calendar table (P1–P13, W53 in P13) on 2026-11-23.

### v34 — Executive Summary leaderboard follows the Admin visitor roster (2026-12-21)
The Visitor Leaderboard (YTD) card on Reports → Executive Summary used to be built only from
visit history — `_aggregateVisitors()` on the year's rows — cut to the top 12. A visitor added
to Admin → Configuration → Visitors but with no visits yet simply never appeared; a visitor
removed/deactivated from that roster dropped off the list entirely once their row count no
longer made the top 12, with no sign they ever existed.
- `_activeVisitorNames_()` (`SVMKPI_REPORTS.gs`) reads CONFIG_VISITORS (`cfg_getConfiguration`)
  and resolves each visitor active/not-active as of today; returns `null` if the config service
  isn't available, so the leaderboard then falls back to visit-history-only (old behaviour).
- `_leaderboardWithRoster_(counted, roster)` adds every **active** roster name missing from
  `counted` at 0 visits, flags every row `active: true/false`, sorts by visits desc, then active
  before not-active, then A→Z — and the **12-row cut is removed** (every visitor is listed now).
- `SVMI_PORTAL.html`: a row with `active === false` renders greyed (55% opacity) with a
  **NOT ACTIVE** tag beside the name; otherwise unchanged.
- An inactive visitor only appears if they have visit history already (counted); an inactive
  roster entry with 0 visits and no history is not added (nothing to show).
- Tests: `tests/v33-visitor-roster-report.test.js` (new file, 12 checks) — kept its original
  filename from the branch (`svmi/v33-visitor-roster-report`); the change itself deployed as
  **v34**, since v33 was already taken live by the KPI/business-calendar fix above before this
  branch was built. No other report (KPI, Store Health, Unvisited) was touched.

### v35 — Admin Configuration idle-detail fix + admin_listAllStores timing (2026-12-21)
Bug: `loadAdminArea()` (`SVMI_PORTAL.html`) put the Admin → Configuration right pane on a
"Loading…" spinner the moment any area was opened — but only RISK (auto-selects its one entity)
and SYSTEM (writes its own note) ever replaced it. For STORES/VISITORS/PURPOSES/COMPLIANCE/KPI,
once the entity list arrived with nothing picked yet (or an empty list, e.g. a fresh KPI area),
the spinner just sat there forever, looking stuck.
- Fix: that one line in `loadAdminArea()` now sets the pane to a plain
  `<div class="admin-note">Pick an item on the left to view or edit it, or click + New to add
  one.</div>` instead of a spinner. The entity-list pane keeps its own spinner; RISK/SYSTEM/an
  error (`adminShowError`) still overwrite this pane exactly as before — no other call site
  changed. Test: `tests/v35-admin-idle-loading.test.js` (new, 5 checks) — static-structure check
  against the real `SVMI_PORTAL.html` (no spinner HTML left in `loadAdminArea()`'s body, the new
  prompt text present, the list pane's spinner untouched, both failure-path `adminShowError` calls
  still present).

**admin_listAllStores timing (measured, not changed — Leo reported 5–10 s on live):**
Benchmarked the real `admin_listAllStores()`/`cfg_resolveAllAsOf()` path (Apps Script code, Node
`vm` sandbox, same pattern as `tests/admin-api.test.js`) against synthetic `CONFIG_STORES` rosters
at several sizes, since there is no way to read live's actual Apps Script Executions log from this
environment:

| Synthetic store count | In-sandbox wall time | Full `CONFIG_STORES` sheet reads |
|---|---|---|
| 221 (D-035's real live count at the time) | 9 ms | 1 |
| 600 (PLAN's own "~600 stores" estimate) | 10 ms | 1 |
| 1,000 | 16 ms | 1 |
| 2,000 | 28 ms | 1 |

`admin_listAllStores()` already calls the batched `cfg_resolveAllAsOf()` (the v25 fix noted in its
own comment: "one CONFIG_STORES read for every store (was one read per store)") — confirmed by the
read counter above: exactly **one** full-sheet read regardless of store count, O(n) not O(n²).
So the function's own algorithm is not the bottleneck; these synthetic numbers (sub-30ms even at
2,000 stores) are nowhere near the 5–10s Leo sees live. The likely real cause, consistent with
F0's own live measurements elsewhere in this file ("trivial calls take ~1.5–3s… per-call overhead
is a big share of the wait"): `loadAdminArea()` makes it worse by calling `admin_getAreaSchema`
and *then*, only in that callback, `admin_listAllStores` — two serial Apps Script round-trips
instead of one, each paying live's per-call network/runtime overhead on top of whatever
`admin_listAllStores` itself actually costs server-side on the real ~600-row sheet. **Not fixed
this pass, per instruction** — a real fix would need live Execution-log timing (not a synthetic
sandbox) to confirm where the real 5–10s actually goes before changing anything.

### Decisions needed from Leo

| # | Question | Recommendation |
|---|----------|----------------|
| L1 | Delete a visit: void (hidden, restorable) or permanent? | ✅ Leo 2026-10-07: void |
| L2 | Reason required on every edit/void? | ✅ Leo 2026-10-07: yes |
| L3 | KPI 2026: year dropdown, or fixed to 2026? | ✅ year dropdown (v30, recommended default) |
| L4 | Store Health refresh after an admin save: background (a minute later) or on next Store Health open? | Background |
| L5 | Order F1+F2 → F3+F4 → F5 → F6 → F7 → F8, then D.4/D.5 | As listed |
| L6a | Weekly history: by **date visited** or by **date submitted**? | ✅ Leo 2026-10-07: **date submitted** (date visited shown per row) |
| L6b | Weekly history: this week only, or ◀ ▶ to older weeks? | ✅ Leo 2026-10-07: ◀ ▶ allowed |
| L7 | Deployment: keep "anyone, runs as deployer" (only you are recognised) or require Google sign-in so admins/visitors are known? | Decide before F4.8 |

## 🧱 Phase C — visit tables in Google Sheets (live in v14)

Decision 2026-10-03: stay in Google Sheets, but with proper tables; MASTER_LOG becomes the audit trail.
Design: [`PHASE_C_TABLES.md`](PHASE_C_TABLES.md) (mirrors `database/migrations/008_store_visits.sql`).

| Step | Status |
|---|---|
| `STORE_VISITS` + `STORE_VISIT_VISITORS`, stable content-derived Visit IDs | ✅ built (`SVMKPI_TABLES.gs`) |
| System Tools → Rebuild Visit Tables / Check Visit Tables | ✅ built |
| Input Portal dual-write (never blocks a submission) | ✅ built (one line in `INPUT_PORTAL.gs`) |
| Tests | ✅ `tests/visit-tables.test.js` (48 checks) |
| Deploy, run Rebuild once, then Check | ✅ v14, 2026-10-03: **In sync — 1,136 visits, 1,248 visitor links**; rebuild took ~18 s |
| C.1 Data cleanup before Phase D | ✅ 2026-10-04 (v15–v18): every visit has a Store ID; closed stores created; Figaro Sta. Maria merged; 16+ stores given the same name as the other brand's store (Leo: "naka set na tamang store names") |
| Phase D: reports read the tables instead of MASTER_LOG | 🟡 D.1 Visited This Month + D.2 Unvisited/NAC live (v23, switched to visit tables 2026-10-04); D.3 Store Insights (v24); D.4 Store Health built (v27); next D.5 Executive Summary/KPI |
| Phase E: MASTER_LOG audit-trail only | ⏳ later |

### C.1 — status 2026-10-04

- Re-running *Migrate Legacy SETTINGS Data* (2026-10-03) took visits with no Store ID from **230 → 22**
  and cleared the unknown-visitor note.
- The 22 visits are 11 names: SHANGRILA (10), VERSAILLES (2), GLORIETTA (2), VICTORY MALL PASAY, VLI CUBAO,
  VLI PASAY, URDANETA FIGARO, MANULIFE 1, MANULIFE 2, STA. MARIA, and SM SAN PEDRO (Leo reconciled it
  to SAN PEDRO by hand).
- Leo: the leftover names are **closed stores** → *New store — closed*. URDANETA FIGARO is its own Figaro
  store (URDANETA is the Angel's Pizza one).
- Leo: Figaro **SANTA MARIA** and **STA MARIA** are **one store** → *Merge*, one name plain **STA. MARIA**
  (no "(F)" — the Brand column filters). Angel's Pizza STA. MARIA stays a separate store with the same name.
- **Same name across brands (decision 2026-10-04, Leo: option B):** the Input Portal now submits the picked
  **Store ID**; the duplicate check, MASTER_LOG column I and the resolver use it. Reports/SETTINGS mirror treat a
  name as the key unless two brands share it, then NAME+BRAND (`svmiStoreKey_`, SVMKPI_CORE.gs). Store Name
  Matching only refuses a name already used by a store of the SAME brand. Branch `svmi/store-id-identity`
  (on top of `svmi/store-name-matching`). **Live as v16 (2026-10-04)**; v15 = Store Name Matching alone.
- Leo: several stores were given a slightly different spelling only to avoid the clash (e.g. "STA. MARIA (F)").
  Store Name Matching **section 4 — Same name as another brand's store** lists each one with the other brand's
  spelling (pre-ticked when they differ only by "(F)"/FIGARO/punctuation) and renames the store + its past
  MASTER_LOG rows (brand and Store ID unchanged). A store already changed today can be renamed tomorrow
  (one config version per day). Branch `svmi/same-name-rename` → v17.
- Leo: must scale — one name can belong to 3+ brands. Tested: portal, SETTINGS mirror, Visited/Unvisited/NAC,
  Store Health, Store Insights, visit tables and section 4 with SM NORTH × Angel's Pizza / Figaro / Tien Ma's.
  Brand tags ("(F)", "TM", "AP", …) are one table, `SMT_BRAND_TAGS` (SVMKPI_STORE_MATCH.gs).
  Still not scalable without code: the brand list itself (`APPROVED_BRANDS`); two stores of the SAME brand can't
  share a name (by design).
- Tool: **Admin → Tools → Store Name Matching** (v15, `SVMKPI_STORE_MATCH.gs`, design in
  [`PHASE_C_TABLES.md`](PHASE_C_TABLES.md#c1--store-name-matching-admin--tools)). Find → check each choice →
  Preview → Apply. Run it when nobody is submitting visits. Afterwards Check Visit Tables should show 0 visits
  with no Store ID.
- Also worth fixing with the tool's section 3: the typo **SAN MIGUEL (F))** → SAN MIGUEL (F).

### C.1 — data notes from the first Check (2026-10-03, kept for history)

- **230 visits with no Store ID.** Names shown are almost all S–W (Shangrila, Tien Mas Makati/Retiro, Timog,
  Trinoma, UN Ave Shell, V Mapa, Valenzuela, Veloce, WM North EDSA). Live has **no `CONFIG_UNMAPPED_STORES` tab**,
  which the SETTINGS → Configuration migration only creates when it finishes — so the original migration most
  likely stopped partway through the store list (the code notes it used to time out; fixed by D-034/D-035).
  Phase D takes brand/region from CONFIG_STORES via Store ID, so these must be mapped first.
  **Fix:** Admin → Tools → *Migrate Legacy SETTINGS Data* (existing, additive, skips what exists) →
  *Rebuild Visit Tables* → *Check Visit Tables*. Whatever is still unmapped after that is a real typo or a
  store missing from SETTINGS, and will be listed in `CONFIG_UNMAPPED_STORES`.
- **Visitors not in CONFIG_VISITORS:** CHEF ARVIN, CHA, LEOREYY. The same migration adds names from the
  SETTINGS!F roster; any left over need Leo's call (real person → add in Admin → Configuration → Visitors;
  typo → decide how to map).
- Live has no `CONFIG_COMPLIANCE`, `CONFIG_RISK` or `CONFIG_KPI` tabs, so NAC cadence, Store Health thresholds
  and KPI targets run on the built-in defaults. Fine for now; set them in Admin → Configuration when the rules change.

Also confirmed 2026-10-03: the PostgreSQL design in `database/` still runs end-to-end on PostgreSQL 16
(12 migrations, fixture import, 29/29 validation, 158/158 dry-run checks). Setup note: `pgcrypto` must be
enabled by a superuser before migrations, and the importer must run as `svmi_migrator`.

## ⚙️ Configuration checklist (what must be set up)

| Where | What | Needed for |
|---|---|---|
| SETTINGS!G2:G | Admin emails (one per row) — **must include the deployer's account** | System Tools, config editing |
| SETTINGS!I2 | Guest password (blank = no password) | Portal lock screen |
| CONFIG_STORES | Every store: name, brand, region, category, status | Input Portal list, compliance, risk |
| CONFIG_VISITORS | Every visitor name | Visited By list, leaderboard |
| CONFIG_PURPOSES | Purposes beyond the 4 built-in ones (+ optional risk weight) | Purpose list, reports |
| CONFIG_COMPLIANCE | One rule per store category (NCR, NEAR / FAR / FLIGHT PROVINCIAL): cadence + required visits | Unvisited / NAC |
| CONFIG_RISK | Low / Medium / High thresholds | Store Health tiers |
| CONFIG_KPI | KPI targets per purpose / visitor | KPI report |

Known gaps (not configurable yet):
- **Brands and regions are hard-coded** (`APPROVED_BRANDS` / `APPROVED_REGIONS` in SVMKPI_CORE.gs). A 6th brand
  needs a code change, otherwise its visits are left out of the brand sections of reports.
- Store category list is also hard-coded (`APPROVED_CATEGORIES`).
- `DATA_YEAR = 2026` in SVMKPI_CORE.gs is unused (dead code) — safe, can be removed later.

## ⏸️ Parked — security (after everything works)

- Server-side password check on every data function
- Guest password stored in browser localStorage
- Turn MFA enforcement on (`IDENTITY_MFA_ENFORCED`)
- Deployment setting itself (`USER_DEPLOYING` + anonymous) — see #5 check

## Live checklist (after v12 deploy)

1. Reports → Executive Summary loads; numbers look right for 2026
2. Unvisited / NAC, Store Insights, Visits This Month load
3. Executions → note `[SVMI PERF] … ms` for each screen (#7)
4. **#5:** open as a SETTINGS!G admin who is *not* the deployer — do System
   Tools work? With `USER_DEPLOYING`, likely only the deployer is seen as admin.
5. Submit one test visit through Input Portal

## Tests

42 files, all passing (`node tests/<file>.test.js`) — v25 added `tests/v25-fixes.test.js` (60), v26/27 `tests/v26-speed.test.js` (24), v28 `tests/v28-tools-audit.test.js` (35), v29 `tests/v29-week-history.test.js` (32), v30 `tests/v30-past-years.test.js` (26), v31 `tests/v31-visit-edit.test.js` (49), v32 `tests/v32-calendar-colors.test.js` (70; +12 for v33's KPI business-calendar work, folded into the same file), v33's KPI/roster-history fix grew `tests/kpi-roster-history.test.js` to 17 (no new file), v34 added `tests/v33-visitor-roster-report.test.js` (12 — kept its branch-era filename), v35 added `tests/v35-admin-idle-loading.test.js` (5). Full-suite total: 2171 assertions, 0 failures.
`store-name-matching-ui.test.js` clicks through the real `SVMI_PORTAL.html` with the real `.gs` code
behind it (Playwright); the other portal tests use the demo page.
