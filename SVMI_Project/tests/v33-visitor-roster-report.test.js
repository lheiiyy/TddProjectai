// v33 — Executive Summary leaderboard follows the Admin visitor roster.
// New visitor shows with 0 visits; inactive visitors stay, flagged not active;
// no 12-row cut. Runs the REAL Apps Script code in a vm sandbox.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'Apps Script', f), 'utf8');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { console.log('  ✓ ' + name); pass++; }
  else { console.log('  ✗ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); fail++; }
}

function sandbox(versions, withCfg) {
  const sb = {
    SpreadsheetApp: { BorderStyle: { SOLID: 1, SOLID_MEDIUM: 2, SOLID_THICK: 3, DOTTED: 4, DASHED: 5, DOUBLE: 6 }, getActiveSpreadsheet: () => ({ getSheetByName: () => null }) },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    Utilities: { formatDate: () => '' }, Logger: { log() {} }, console: { log() {} },
  };
  if (withCfg) {
    sb.CFG_AREA = { VISITORS: 'VISITORS' };
    sb._cfg_today = () => new Date('2026-12-21T00:00:00');
    sb.cfg_getConfiguration = () => versions;
    sb._cfg_resolveAsOf = (vs, d) => vs.find(v => v.status === 'ACTIVE' && v.effectiveFrom <= d && (!v.effectiveTo || v.effectiveTo >= d)) || null;
  }
  vm.createContext(sb);
  ['SVMKPI_CORE.gs', 'SVMKPI_LAYOUT.gs', 'SVMKPI_REPORTS.gs'].forEach(f => vm.runInContext(src(f), sb));
  return sb;
}
const D = s => new Date(s + 'T00:00:00');
const ver = (id, status, from, to) => ({ entityId: id, status, effectiveFrom: D(from), effectiveTo: to ? D(to) : null });

console.log('\n── roster map ──');
{
  const sb = sandbox([ver('LEO', 'ACTIVE', '2026-01-01'), ver('NEWBIE', 'ACTIVE', '2026-12-20'),
                      ver('OLDTIMER', 'ACTIVE', '2026-01-01', '2026-06-30'), ver('OFF', 'INACTIVE', '2026-01-01')], true);
  const m = sb._activeVisitorNames_();
  check('active visitor = true', m.LEO === true, m);
  check('brand-new visitor = true', m.NEWBIE === true, m);
  check('ended visitor = false', m.OLDTIMER === false, m);
  check('deactivated visitor = false', m.OFF === false, m);
  check('no config service → null (fallback)', sandbox([], false)._activeVisitorNames_() === null);
}

console.log('\n── leaderboard merge ──');
{
  const sb = sandbox([], true);
  const counted = [{ name: 'LEO', total: 20 }, { name: 'OLDTIMER', total: 5 }, { name: 'GHOST', total: 2 }];
  const roster = { LEO: true, NEWBIE: true, OLDTIMER: false };
  const rows = sb._leaderboardWithRoster_(counted, roster);
  const by = n => rows.find(r => r.name === n);
  check('new visitor listed with 0 visits', by('NEWBIE') && by('NEWBIE').total === 0 && by('NEWBIE').active === true, rows);
  check('not-active visitor kept, flagged', by('OLDTIMER') && by('OLDTIMER').active === false, rows);
  check('visitor not in roster at all = not active', by('GHOST').active === false, rows);
  check('sorted by visits high→low', rows.map(r => r.name).join() === 'LEO,OLDTIMER,GHOST,NEWBIE', rows.map(r => r.name));
  const noRoster = sb._leaderboardWithRoster_(counted, null);
  check('no roster → everyone active, history only', noRoster.length === 3 && noRoster.every(r => r.active), noRoster);
  const many = []; for (let i = 0; i < 20; i++) many.push({ name: 'V' + i, total: 20 - i });
  check('no cut at 12 rows', sb._leaderboardWithRoster_(many, null).length === 20);
}

console.log('\n── portal ──');
{
  const html = src('SVMI_PORTAL.html');
  check('portal greys + tags NOT ACTIVE rows', /r\.active === false/.test(html) && html.includes('NOT ACTIVE'));
}

console.log('\n══════════════════════════════════');
console.log('  PASS ' + pass + '   FAIL ' + fail);
process.exit(fail ? 1 : 0);
