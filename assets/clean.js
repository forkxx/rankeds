// Interface limpa: dicas "?", badge, rodapé e cabeçalho que some ao rolar.
const TIPS = [];
function tipify() {
  const root = document.getElementById('app'); if (!root) return;
  TIPS.length = 0;
  const groups = new Map();
  root.querySelectorAll('.note').forEach((n) => {
    if (n.tagName === 'A' || n.closest('.tipwrap') || (n.textContent || '').trim().length < 28) return;
    const host = n.closest('section,.panel,.card');
    const head = host && [...host.querySelectorAll('.hd,.hd2,h2,.ghd')].find((h) => !h.contains(n) || h.classList.contains('ghd'));
    const key = head || n;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(n);
  });
  groups.forEach((notes, key) => {
    if (notes[0] === key) { notes.forEach((n) => n.remove()); return; }
    const id = TIPS.push(notes.map((n) => n.innerHTML).join('<hr>')) - 1;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'tipbtn'; btn.dataset.tip = id; btn.textContent = '?';
    btn.title = 'O que é isto?'; btn.setAttribute('aria-label', 'O que é isto?');
    const isHead = notes[0] !== key;
    if (isHead) {
      const t = key.querySelector('h2,h1');
      if (t && t.parentElement === key) t.after(btn); else key.appendChild(btn);
      notes.forEach((n) => n.remove());
    } else { notes.forEach((n) => n.remove()); }
  });
}
function closeTip() { const b = document.getElementById('tipbubble'); if (b) b.remove(); }
document.addEventListener('click', (e) => {
  const tb = e.target.closest('.tipbtn');
  if (tb) {
    const open = document.getElementById('tipbubble');
    const same = open && open.dataset.id === tb.dataset.tip;
    closeTip(); if (same) return;
    const el = document.createElement('div');
    el.id = 'tipbubble'; el.className = 'tipbubble'; el.dataset.id = tb.dataset.tip; el.setAttribute('role', 'tooltip');
    el.innerHTML = TIPS[Number(tb.dataset.tip)] || '';
    document.body.appendChild(el);
    const r = tb.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    let x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12);
    let y = r.bottom + 8; if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 8);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    return;
  }
  if (!e.target.closest('#tipbubble')) closeTip();
  const bd = e.target.closest('#badge');
  if (bd) bd.classList.toggle('open'); else document.getElementById('badge')?.classList.remove('open');
  const fi = e.target.closest('#foot-i');
  if (fi) { const info = document.getElementById('foot-info'); info.hidden = !info.hidden; fi.setAttribute('aria-expanded', String(!info.hidden)); }
  if (state.adj && !e.target.closest('.adjwrap')) { state.adj = false; render(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeTip(); if (state.adj) { state.adj = false; render(); } } });
window.addEventListener('hashchange', closeTip);
// Cabeçalho: some ao rolar para baixo, volta ao rolar para cima.
(function () {
  let last = window.scrollY || 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY || 0, top = document.querySelector('.top'); if (!top) return;
    if (y > last + 6 && y > 90) { top.classList.add('hide'); closeTip(); }
    else if (y < last - 6 || y < 40) top.classList.remove('hide');
    last = y;
  }, { passive: true });
})();
