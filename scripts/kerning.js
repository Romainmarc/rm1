/* ── CRÉNAGE DES TEXTES ANIMÉS ──
   Les animations découpent les textes en lettres, ce qui annule le crénage prévu
   dans la police (WO, AT, To…). Ce script le rétablit entre chaque paire de lettres.
   Pour les petits textes (header, footer, « Next »), le texte normal est remis en
   place à la fin de l'animation : l'espacement est alors exactement celui de la police. */
(function () {
  const LETTERS = '.char, .tch, .ich, .fc, .tc';
  const SMALL = '.nav-logo, .nav-link, .footer-label, .footer-link, .footer-meta > span, .project-nav-link .dir';

  const ctx = document.createElement('canvas').getContext('2d');
  if ('fontKerning' in ctx) ctx.fontKerning = 'normal';
  const cache = new Map();

  // Crénage entre deux lettres, en em
  function kern(a, b, font) {
    const key = font + '|' + a + b;
    if (!cache.has(key)) {
      ctx.font = font;
      cache.set(key, (ctx.measureText(a + b).width - ctx.measureText(a).width - ctx.measureText(b).width) / 100);
    }
    return cache.get(key);
  }

  function apply() {
    const todo = [];
    document.querySelectorAll(LETTERS).forEach(el => {
      const prev = el.previousSibling;   // une espace entre deux mots n'est pas une lettre
      if (!prev || prev.nodeType !== 1 || !prev.matches(LETTERS)) return;
      const cs = getComputedStyle(el);
      const text = t => cs.textTransform === 'uppercase' ? t.toUpperCase() : t;
      const k = kern(text(prev.textContent), text(el.textContent),
        cs.fontStyle + ' ' + cs.fontWeight + ' 100px ' + cs.fontFamily);
      if (Math.abs(k) > 0.001) todo.push([el, k]);
    });
    todo.forEach(([el, k]) => { el.style.marginLeft = k.toFixed(4) + 'em'; });
    // Le grand texte de l'accueil recalcule sa largeur
    if (todo.length && document.querySelector('.tagline')) window.dispatchEvent(new Event('resize'));
  }

  // Remet le texte d'origine une fois toutes les lettres arrivées
  function settle(root) {
    root.querySelectorAll('.fw, .word').forEach(w => w.replaceWith(w.textContent));
    root.querySelectorAll(LETTERS).forEach(c => c.replaceWith(c.textContent));
    root.normalize();
  }

  const waiting = new Set();
  document.addEventListener('transitionend', e => {
    if (e.propertyName !== 'transform' || !e.target.closest) return;
    const root = e.target.closest(SMALL);
    if (!root || root === e.target || waiting.has(root)) return;
    waiting.add(root);
    (function check() {
      if (root.getAnimations && root.getAnimations({ subtree: true }).some(a => a.effect.target !== root)) {
        setTimeout(check, 200);
        return;
      }
      settle(root);
    })();
  });

  document.fonts.ready.then(apply);
})();
