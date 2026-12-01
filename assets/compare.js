// Gráfico comparativo: um rating por linha, todos os modos principais do jogo no mesmo eixo de tempo.
// Lê só data/<jogo>/history.json (já carregado em state.data) e config/display.json (featured).
state.cmp = { range: 0, hide: [] };

const CMP_COLORS = { human: '#4A90E2', orc: '#E5604D', nightelf: '#B07CF0', undead: '#52C26B', random: '#F5B94C' };
const CMP_FALLBACK = ['#4A90E2', '#E5604D', '#B07CF0', '#52C26B', '#F5B94C', '#2DD4BF', '#F472B6'];

function cmpSeries(id) {
  const d = state.data[id], cur = d?.current;
  if (!cur) return [];
  const feat = state.display?.featured?.[id] ?? [];
  let n = 0;
  return feat.map((mid) => {
    const m = cur.modes.find((x) => x.id === mid);
    const pts = toPts(d.history?.[mid]);
    if (!m || pts.length < 2) return null;
    const key = mid.split('_').pop();
    return {
      id: mid, label: m.label.replace(/^1v1\s+/, ''), color: CMP_COLORS[key] ?? CMP_FALLBACK[n++ % CMP_FALLBACK.length],
      pts, now: m.rating, d30: delta(pts, 30),
    };
  }).filter(Boolean);
}

// Rating só muda quando há partida: a linha segura o valor até o próximo ponto (degraus), sem inventar curvas entre datas distantes.
function stepPath(xy) {
  let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
  for (let i = 1; i < xy.length; i++) d += ` H${xy[i][0].toFixed(1)} V${xy[i][1].toFixed(1)}`;
  return d;
}

function compareChart(id) {
  const all = cmpSeries(id);
  if (all.length < 2) return '';
  const shown = all.filter((s) => !state.cmp.hide.includes(s.id));
  const tEnd = Math.max(...all.map((s) => s.pts[s.pts.length - 1].t));
  const cutoff = state.cmp.range === 0 ? -Infinity : tEnd - state.cmp.range * DAY;
  // Dentro do período, mantém o último ponto anterior como ponto de partida, para a linha não "nascer" no meio.
  const win = shown.map((s) => {
    const inside = s.pts.filter((p) => p.t >= cutoff), before = s.pts.filter((p) => p.t < cutoff).pop();
    return { ...s, w: before && inside.length ? [{ t: cutoff, v: before.v }, ...inside] : inside };
  }).filter((s) => s.w.length);
  const ranges = [[30, '30d'], [90, '90d'], [365, '1 ano'], [0, 'Tudo']];
  const goalVals = [...new Set((state.goals || []).filter((x) => x.game === id && shown.some((s) => s.id === x.mode)).map((x) => x.target))];
  const goal = goalVals.length === 1 ? goalVals[0] : null;

  const W = 800, H = 320, L = 48, R = 780, T = 16, B = 280;
  let body = '<div class="empty">Nenhuma raça selecionada ou sem pontos neste período.</div>', meta = '';
  if (win.length) {
    const vs = win.flatMap((s) => s.w.map((p) => p.v)).concat(goal != null ? [goal] : []);
    const lo = Math.floor((Math.min(...vs) - 15) / 25) * 25, hi = Math.ceil((Math.max(...vs) + 15) / 25) * 25;
    const t0 = Math.min(...win.map((s) => s.w[0].t)), t1 = tEnd;
    const X = (t) => (t1 === t0 ? (L + R) / 2 : L + ((t - t0) / (t1 - t0)) * (R - L));
    const Y = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
    const step = (hi - lo) > 300 ? 100 : (hi - lo) > 150 ? 50 : 25;
    const grid = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) grid.push(`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${R}" y2="${Y(v).toFixed(1)}" stroke="#232A33"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" fill="#9AA4B2" font-size="12">${v}</text>`);
    const yearOf = (t) => new Date(t).getUTCFullYear();
    const lab = (t) => (t1 - t0 > 300 * DAY ? `${shortDate(t)} ${String(yearOf(t)).slice(2)}` : shortDate(t));
    const xl = [0, 0.25, 0.5, 0.75, 1].map((f, i) => { const t = t0 + (t1 - t0) * f; return `<text x="${X(t).toFixed(1)}" y="304" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}" fill="#9AA4B2" font-size="12">${lab(t)}</text>`; }).join('');
    const goalSvg = goal != null ? `<line x1="${L}" y1="${Y(goal).toFixed(1)}" x2="${R}" y2="${Y(goal).toFixed(1)}" stroke="#E6EAF0" stroke-opacity=".5" stroke-dasharray="2 5"/><text x="${R}" y="${(Y(goal) - 6).toFixed(1)}" text-anchor="end" font-size="12" font-weight="600" fill="#E6EAF0">Meta ${nf.format(goal)}</text>` : '';
    const lines = win.map((s) => {
      const xy = s.w.map((p) => [X(p.t), Y(p.v)]), last = s.w[s.w.length - 1];
      const dots = s.w.length <= 40 ? s.w.filter((p) => p.t >= cutoff).map((p) => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="2.4" fill="${s.color}"/>`).join('') : '';
      return `<path d="${stepPath(xy)}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${dots}<circle cx="${X(last.t).toFixed(1)}" cy="${Y(last.v).toFixed(1)}" r="5" fill="${s.color}" stroke="#0E1116" stroke-width="2"/>`;
    }).join('');
    meta = JSON.stringify({ L, R, T, B, t0, t1, lo, hi, s: win.map((s) => ({ l: s.label, c: s.color, p: s.w.map((p) => [p.t, p.v]) })) });
    body = `<div class="cmpwrap" data-cmp="${esc(meta)}"><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;font-family:Inter,sans-serif" role="img" aria-label="Rating de cada raça ao longo do tempo">${grid.join('')}${xl}${goalSvg}${lines}<line class="cmpv" y1="${T}" y2="${B}" stroke="#9AA4B2" stroke-dasharray="3 3" style="display:none;pointer-events:none"/></svg><div class="tip cmptip" hidden></div></div>`;
  }
  const chips = all.map((s) => {
    const off = state.cmp.hide.includes(s.id), dv = s.d30 && s.d30.value ? `<i class="${s.d30.value > 0 ? 'up' : 'down'}">${s.d30.value > 0 ? '▲' : '▼'} ${Math.abs(s.d30.value)}</i>` : '';
    return `<button class="cmpchip" data-cmpmode="${s.id}" aria-pressed="${!off}" style="--c:${s.color}"><span class="sw"></span><span>${esc(s.label)}</span><b>${nf.format(s.now)}</b>${dv}</button>`;
  }).join('');
  return `<section class="panel cmp"><div class="hd"><h2>${id === 'wc3' ? 'Todas as raças' : 'Todos os modos'} · evolução</h2><div class="btns">${ranges.map(([v, l]) => `<button class="btn" data-crange="${v}" aria-pressed="${state.cmp.range === v}" ${state.cmp.range === v ? 'style="background:#232A33;border-color:#3A4452"' : ''}>${l}</button>`).join('')}</div></div>
    <div class="cmpchips">${chips}</div>${body}
    <span class="note">Cada ponto é o rating ao fim de um dia com partida; entre pontos a linha mantém o valor anterior. Toque num item da legenda para esconder ou mostrar a linha. Variação ao lado de cada raça: últimos 30 dias.</span></section>`;
}

// Dica: valor de todas as raças na data sob o cursor.
function cmpTip(e) {
  const w = e.target.closest?.('.cmpwrap'); if (!w) return;
  const svg = w.querySelector('svg'), tip = w.querySelector('.cmptip'), vl = w.querySelector('.cmpv');
  const m = w._m ?? (w._m = JSON.parse(w.dataset.cmp));
  const r = svg.getBoundingClientRect(); if (!r.width) return;
  const vx = ((e.clientX - r.left) / r.width) * 800;
  const t = m.t0 + ((Math.min(Math.max(vx, m.L), m.R) - m.L) / (m.R - m.L)) * (m.t1 - m.t0);
  const rows = m.s.map((s) => {
    let v = null; for (const p of s.p) { if (p[0] <= t + DAY / 2) v = p[1]; else break; }
    return v == null ? null : { l: s.l, c: s.c, v };
  }).filter(Boolean).sort((a, b) => b.v - a.v);
  const x = m.L + ((t - m.t0) / (m.t1 - m.t0 || 1)) * (m.R - m.L);
  vl.style.display = ''; vl.setAttribute('x1', x); vl.setAttribute('x2', x);
  tip.hidden = false;
  tip.innerHTML = `<small>${dateFmt(t)}</small>${rows.map((q) => `<span class="cmprow"><i style="background:${q.c}"></i>${esc(q.l)} <b>${nf.format(q.v)}</b></span>`).join('')}`;
  tip.style.left = `${Math.min(84, Math.max(16, (x / 800) * 100))}%`;
}
function cmpTipOff(e) {
  const w = e.target.closest?.('.cmpwrap'); if (!w || w.contains(e.relatedTarget)) return;
  w.querySelector('.cmpv').style.display = 'none'; w.querySelector('.cmptip').hidden = true;
}
$app.addEventListener('pointermove', cmpTip);
$app.addEventListener('pointerdown', cmpTip);
$app.addEventListener('pointerout', cmpTipOff);

$app.addEventListener('click', (e) => {
  const r = e.target.closest?.('button[data-crange]');
  if (r) { state.cmp.range = Number(r.dataset.crange); render(); return; }
  const c = e.target.closest?.('button[data-cmpmode]');
  if (!c) return;
  const id = c.dataset.cmpmode, h = state.cmp.hide;
  state.cmp.hide = h.includes(id) ? h.filter((x) => x !== id) : [...h, id];
  render();
});
