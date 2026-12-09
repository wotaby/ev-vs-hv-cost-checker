#!/usr/bin/env python3
"""Logic T01-T06 (via node calc.js) + static checks. exit 0 on pass."""
import json, subprocess, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
fails = []
js = """const c=require(process.argv[1]+'/calc.js'),cs=require(process.argv[1]+'/tests/cases.json');
console.log(JSON.stringify(cs.map(t=>({id:t.id,r:c.calculate(t.input),e:t.expect}))))"""
out = json.loads(subprocess.check_output(['node', '-e', js, str(root)]))
for t in out:
    for k, v in t['e'].items():
        if t['r'].get(k) != v: fails.append(f"{t['id']}.{k}: got {t['r'].get(k)} want {v}")
html = (root/'index.html').read_text(encoding='utf-8')
allsrc = html + (root/'app.js').read_text(encoding='utf-8') + (root/'calc.js').read_text(encoding='utf-8')
checks = {
 'tag henachokoo09-22': 'henachokoo09-22' in html,
 'note.com/wotaby': 'https://note.com/wotaby' in html,
 'badge': '参考目安（2026年12月時点）' in html,
 'localStorage key': 'ev_vs_hv_cost_checker_v1' in allsrc,
 'disclaimer': '免責事項' in html,
 'no twitter': not any(s in allsrc.lower() for s in ['twitter.com', 'x.com/', 'hatena']),
 'no a8': 'a8.net' not in allsrc.lower(),
 'no env/secrets': '.env' not in allsrc,
 'reset/copy/chart': all(i in html for i in ['id="reset"', 'id="copy"', 'id="chart"', 'id="table"']),
 'Math.round used': 'Math.round' in (root/'calc.js').read_text(encoding='utf-8'),
}
for n, ok in checks.items():
    if not ok: fails.append('static: ' + n)
print('FAIL' if fails else 'PASS', *fails, sep='\n' if fails else ' ')
print(f'cases={len(out)} static={len(checks)}')
sys.exit(1 if fails else 0)
