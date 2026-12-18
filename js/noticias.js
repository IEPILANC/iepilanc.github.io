/* =========================================================
   IEPI LAN-C · Línea de noticias cristianas (Inicio)
   Lee noticias.json, que una acción de GitHub actualiza 4 veces al día
   con los titulares de Protestante Digital (herramientas/noticias.mjs).
   ========================================================= */
(function () {
  'use strict';
  var caja = document.getElementById('noticiasBox');
  if (!caja) return;
  var VISIBLES = 3;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hace(iso) {
    if (!iso) return '';
    var min = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (min < 60) return 'Hace ' + Math.max(1, min) + ' min';
    var h = Math.round(min / 60); if (h < 24) return 'Hace ' + h + (h === 1 ? ' hora' : ' horas');
    var d = Math.round(h / 24); return d === 1 ? 'Ayer' : 'Hace ' + d + ' días';
  }
  fetch('noticias.json?t=' + Math.floor(Date.now() / 36e5), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    var lista = d && d.noticias || [];
    if (!lista.length) return;
    var enlaces = lista.map(function (n) { return '<a href="' + esc(n.enlace) + '" target="_blank" rel="noopener" tabindex="-1">' + esc(n.titulo) + '</a>'; }).join('<span class="ticker-sep">✦</span>');
    var pista = document.getElementById('tickerPista');
    pista.innerHTML = '<span>' + enlaces + '<span class="ticker-sep">✦</span></span><span>' + enlaces + '<span class="ticker-sep">✦</span></span>';
    var largo = lista.reduce(function (t, n) { return t + n.titulo.length; }, 0);
    pista.style.setProperty('--dur', Math.max(30, Math.round(largo / 7)) + 's');
    var ul = document.getElementById('noticiasLista'), mas = document.getElementById('noticiasMas');
    ul.innerHTML = lista.map(function (n, i) {
      return '<li' + (i >= VISIBLES ? ' class="extra" hidden' : '') + '><a href="' + esc(n.enlace) + '" target="_blank" rel="noopener"><b>' + esc(n.titulo) + '</b>' +
        (n.resumen ? '<span class="noticia-res">' + esc(n.resumen) + '</span>' : '') +
        '<small>' + esc(hace(n.fecha)) + ' · ' + esc(n.fuente || 'Protestante Digital') + '</small></a></li>';
    }).join('');
    mas.hidden = lista.length <= VISIBLES;
    mas.onclick = function () {
      var abrir = mas.dataset.abierto !== '1';
      ul.querySelectorAll('.extra').forEach(function (li) { li.hidden = !abrir; });
      mas.dataset.abierto = abrir ? '1' : '';
      mas.textContent = abrir ? 'Ver menos' : 'Ver más noticias';
    };
    caja.hidden = false;
  }).catch(function () { /* sin noticias: la sección queda oculta */ });
})();
