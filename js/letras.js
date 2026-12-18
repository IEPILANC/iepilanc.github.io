/* =========================================================
   IEPI LAN-C · Letras con movimiento
   - El saludo ("Buenos días") y el título de cada sección aparecen letra por letra.
   - El título del próximo culto entra palabra por palabra.
   - El nombre "IEPI LAN-C" de la cabecera tiene un brillo que pasa cada tanto (en CSS).
   Respeta "reducir movimiento" del teléfono. Los lectores de pantalla leen el texto normal.
   ========================================================= */
(function () {
  'use strict';
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function letras(el, paso) {
    if (!el) return;
    var texto = el.textContent.trim();
    if (!texto || el.dataset.letrasDe === texto) { reiniciar(el); return; }
    el.dataset.letrasDe = texto;
    el.setAttribute('aria-label', texto);
    var n = 0, html = '';
    texto.split(' ').forEach(function (pal, i) {
      if (i) html += ' ';
      html += '<span class="pal" aria-hidden="true">';
      for (var k = 0; k < pal.length; k++) html += '<span class="letra" style="--d:' + (n++ * paso) + 'ms">' + pal[k].replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</span>';
      html += '</span>';
    });
    el.innerHTML = html;
    el.classList.add('con-letras');
    reiniciar(el);
  }
  function palabras(el) {
    if (!el || el.dataset.palabrasDe === el.textContent) return;
    var texto = el.textContent.trim(); el.dataset.palabrasDe = texto;
    el.setAttribute('aria-label', texto);
    el.innerHTML = texto.split(' ').map(function (p, i) { return '<span class="palabra" aria-hidden="true" style="--d:' + (i * 90) + 'ms">' + p.replace(/[&<>]/g, '') + '</span>'; }).join(' ');
    el.dataset.palabrasDe = el.textContent;
  }
  function reiniciar(el) { el.classList.remove('animar'); void el.offsetWidth; el.classList.add('animar'); }

  /* Saludo de Inicio */
  letras(document.getElementById('saludo'), 45);

  /* Título de cada sección al abrirla */
  document.querySelectorAll('[data-panel]').forEach(function (p) {
    var h = p.querySelector('.pagina h1');
    if (!h) return;
    new MutationObserver(function () { if (!p.hidden) letras(h, 28); }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
    if (!p.hidden) letras(h, 28);
  });
  var inicio = document.getElementById('inicio');
  if (inicio) new MutationObserver(function () { if (!inicio.hidden) letras(document.getElementById('saludo'), 45); }).observe(inicio, { attributes: true, attributeFilter: ['hidden'] });

  /* Título del próximo culto */
  var hero = document.getElementById('proximo');
  if (hero) {
    var mirar = function () { palabras(hero.querySelector('.hero-titulo')); };
    new MutationObserver(mirar).observe(hero, { childList: true });
    mirar();
  }
})();
