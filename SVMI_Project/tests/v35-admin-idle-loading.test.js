// v35 — Admin → Configuration: right pane must not sit on a "Loading…" spinner
// when nothing is selected.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'Apps Script', 'SVMI_PORTAL.html'), 'utf8');
let pass = 0, fail = 0;
function check(n, c) { console.log((c ? '  ✓ ' : '  ✗ ') + n); c ? pass++ : fail++; }
const i = html.indexOf('function loadAdminArea(');
const body = html.slice(i, html.indexOf('\nfunction adminEntityRowHtml', i));
check('loadAdminArea found', i > 0 && body.length > 100);
check('detail pane no longer set to a spinner', !/adminDetailCol'\)\.innerHTML = '<div class="state-msg"><div class="spinner">/.test(body));
check('detail pane shows a pick-an-item prompt', /adminDetailCol'\)\.innerHTML = '<div class="admin-note">Pick an item/.test(body));
check('list pane keeps its spinner', /adminEntityList'\)\.innerHTML = '<div class="state-msg"[^>]*><div class="spinner">/.test(body));
check('failure handler still clears both panes', /adminShowError\('adminDetailCol'/.test(body) && /adminShowError\('adminEntityList'/.test(body));
console.log('\n  PASS ' + pass + '   FAIL ' + fail);
process.exit(fail ? 1 : 0);
