// Instalar como aplicativo: registra o service worker e liga o botão do rodapé.
(function () {
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  const btn = document.getElementById('install-btn'), hint = document.getElementById('install-hint');
  if (!btn) return;
  const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let deferred = null;
  const say = (t) => { hint.textContent = t; hint.hidden = !t; };
  const done = () => { btn.hidden = true; say('Aplicativo instalado. Abra o Rankeds pelo ícone na sua tela.'); };
  if (standalone()) { btn.hidden = true; return; }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', done);
  btn.addEventListener('click', async () => {
    if (deferred) {
      deferred.prompt();
      const r = await deferred.userChoice.catch(() => null);
      deferred = null;
      if (r && r.outcome === 'accepted') done();
      return;
    }
    if (ios) say('No iPhone/iPad: toque em Compartilhar (quadrado com seta) e depois em "Adicionar à Tela de Início".');
    else if (/Firefox/.test(ua)) say('O Firefox não instala sites como aplicativo no computador. Abra no Chrome ou no Edge e clique de novo.');
    else say('Use o menu do navegador (⋮) e escolha "Instalar Rankeds" ou "Adicionar à tela inicial".');
  });
})();
