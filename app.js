(function () {
  'use strict';
  var KEY = 'ev_vs_hv_cost_checker_v1', C = window.EVCalc, D = C.DEFAULTS;
  var NUM = Object.keys(D).filter(function (k) { return typeof D[k] === 'number'; });
  var BOOL = ['cevActive', 'includeClawback'];
  var $ = function (id) { return document.getElementById(id); };
  var yen = function (n) { return Math.round(n).toLocaleString('ja-JP') + '円'; };
  var NAMES = { EV: 'EV', HV: 'ハイブリッド', GAS: 'ガソリン車' };
  function store(set, v) { try { if (set) localStorage.setItem(KEY, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function write(s) {
    NUM.forEach(function (k) { if ($(k)) $(k).value = s[k]; });
    BOOL.forEach(function (k) { $(k).checked = !!s[k]; });
    $('publicPlan').value = s.publicPlan; $('preset').value = s.preset || 'middle_suv';
  }
  function read() {
    var s = { publicPlan: $('publicPlan').value, preset: $('preset').value };
    NUM.forEach(function (k) { var v = parseFloat($(k).value); s[k] = isFinite(v) ? v : D[k]; });
    BOOL.forEach(function (k) { s[k] = $(k).checked; });
    s.years = Math.min(15, Math.max(1, Math.round(s.years)));
    s.homeChargeRatio = Math.min(100, Math.max(0, s.homeChargeRatio));
    s.annualKm = Math.max(0, s.annualKm);
    return s;
  }
  function render() {
    var s = read(), r = C.calculate(s); store(true, s);
    $('winner').textContent = '最安ルート：' + NAMES[r.cheapest] + '（' + s.years + '年・総走行' + r.totalKm.toLocaleString('ja-JP') + 'kmの実質総コスト ' + yen(r[r.cheapest.toLowerCase() + 'Total']) + '）';
    var keys = ['EV', 'HV', 'GAS'], max = Math.max(r.evTotal, r.hvTotal, r.gasTotal, 1);
    $('cards').innerHTML = keys.map(function (k) { var l = k.toLowerCase();
      return '<div class="card' + (k === r.cheapest ? ' best' : '') + '"><b>' + NAMES[k] + '</b>' + yen(r[l + 'Total']) + '<br>' + r[l + 'PerKm'] + '円/km</div>'; }).join('');
    $('chart').innerHTML = keys.map(function (k, i) { var l = k.toLowerCase(), w = Math.max(2, Math.round(r[l + 'Total'] / max * 230));
      return '<text x="0" y="' + (22 + i * 40) + '" font-size="11" fill="currentColor">' + NAMES[k] + '</text><rect x="80" y="' + (8 + i * 40) + '" width="' + w + '" height="22" rx="3" fill="' + (k === r.cheapest ? '#1a7f37' : '#6b8ec9') + '"/><text x="' + (84 + Math.min(w, 190)) + '" y="' + (24 + i * 40) + '" font-size="10" fill="' + (w > 190 ? '#fff' : 'currentColor') + '">' + Math.round(r[l + 'Total'] / 10000) + '万円</text>'; }).join('');
    $('perkm').textContent = '1kmあたり走行エネルギー代：EV ' + r.evPerKm + '円 / HV ' + r.hvPerKm + '円 / ガソリン ' + r.gasPerKm + '円。EV vs HV 損益分岐走行距離（年間）：' +
      (r.breakevenKm === null ? '走行距離では回収不可' : r.breakevenKm === 0 ? '初期費用差なしで最初からEVが有利' : r.breakevenKm.toLocaleString('ja-JP') + ' km');
    var rows = [['初期費用', 'Initial'], ['エネルギー代', 'Energy'], ['税金', 'Tax'], ['メンテ費', 'Maint'], ['実質総コスト', 'Total']];
    $('table').innerHTML = '<tr><th></th><th>EV</th><th>HV</th><th>ガソリン</th></tr>' + rows.map(function (x) {
      return '<tr><td>' + x[0] + '</td>' + ['ev', 'hv', 'gas'].map(function (p) { return '<td>' + yen(r[p + x[1]]) + '</td>'; }).join('') + '</tr>'; }).join('');
    var al = [];
    al.push(['warn', '① CEV補助金：令和7年度補正は2026年11月20日到着分で受付終了。以降の購入は次期予算待ちまたは無補助の可能性（要ディーラー確認）。']);
    if (s.cevActive && s.cevSubsidy > 0 && s.years < 4) al.push(['warn', '② 保有義務：4年（3年）未満の売却は事前承認と補助金返納が必要。返納リスク目安 ' + yen(r.clawbackRisk) + '。']);
    if (r.fuelReversal) al.push(['warn', '③ 燃料単価逆転：EV ' + r.evPerKm + '円/km ＞ HV ' + r.hvPerKm + '円/km。外充電中心だとEVが割高になります。']);
    if (r.empFixedLoss) al.push(['warn', '④ eMP会員の月額固定費（1,650円）が走行量・外充電比率に対して割高な可能性。']);
    al.push(['', '⑤ 自家用EVの重量税は2028年5月から課税開始予定。冬季は電費が低下します（上の冬季電費低下欄で反映）。']);
    $('alerts').innerHTML = al.map(function (a) { return '<li class="' + a[0] + '">' + a[1] + '</li>'; }).join('');
    $('checklist').textContent = ['【購入前チェックリスト】', '□ CEV補助金の受付状況と保有義務（4年/3年）を確認した', '□ 自宅充電の可否と工事費の見積もりを取った', '□ 外充電の割合とプラン（単価・月額）を確認した', '□ 冬季の電費低下を見込んだ', '□ 2028年5月からのEV重量税課税を把握した', '□ 試算結果：最安は' + NAMES[r.cheapest] + '（EV ' + yen(r.evTotal) + ' / HV ' + yen(r.hvTotal) + ' / ガソリン ' + yen(r.gasTotal) + '）※参考目安（2026年12月時点）'].join('\n');
  }
  function applyPreset(name) { var p = C.PRESETS[name]; Object.keys(p).forEach(function (k) { if (k !== 'label' && $(k)) $(k).value = p[k]; }); }
  var saved = store(false); var init = {}; Object.keys(D).forEach(function (k) { init[k] = D[k]; });
  init.preset = 'middle_suv'; if (saved) Object.keys(saved).forEach(function (k) { init[k] = saved[k]; });
  write(init);
  $('preset').addEventListener('change', function () { applyPreset($('preset').value); render(); });
  Array.prototype.forEach.call(document.querySelectorAll('#form input,#form select'), function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  $('reset').addEventListener('click', function () { try { localStorage.removeItem(KEY); } catch (e) {} var d = {}; Object.keys(D).forEach(function (k) { d[k] = D[k]; }); d.preset = 'middle_suv'; write(d); render(); });
  $('copy').addEventListener('click', function () {
    var t = $('checklist').textContent, ok = function () { $('copied').textContent = 'コピーしました'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { $('copied').textContent = 'コピーできませんでした'; });
    else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) {} document.body.removeChild(a); }
  });
  render();
})();
