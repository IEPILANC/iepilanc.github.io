/* =========================================================
   IEPI LAN-C · Decoración de Navidad
   Solo actúa cuando la temporada "navidad" está activa (ver index.html):
   - Guirnalda de luces bajo la cabecera.
   - Nieve suave que cae (se apaga si el teléfono pide menos animación).
   - Estrella dorada en la tarjeta del próximo culto.
   - Saludo navideño junto a la bienvenida.
   - Botón ❄ en la cabecera para quitar o volver a poner la nieve.
   ========================================================= */
(function () {
  'use strict';
  var raiz = document.documentElement;
  if (raiz.dataset.temporada !== 'navidad') return;

  var CLAVE = 'navidad-nieve';
  var menosMov = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
  function guardar(v) { try { localStorage.setItem(CLAVE, v); } catch (e) { /* sin almacenamiento */ } }

  /* Guirnalda de luces */
  var barra = document.querySelector('.barra');
  if (barra && !document.querySelector('.guirnalda')) {
    var g = document.createElement('div');
    g.className = 'guirnalda'; g.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < 24; i++) html += '<i style="--i:' + i + '"></i>';
    g.innerHTML = html;
    barra.appendChild(g);
  }

  /* Saludo navideño */
  var lead = document.querySelector('.saludo .lead');
  if (lead && !lead.dataset.navidad) {
    lead.dataset.navidad = '1';
    lead.innerHTML = '<span class="feliz-navidad">¡Feliz Navidad! ✨</span> ' + lead.textContent.replace(/^Que Dios te bendiga\.\s*/, 'Que Dios te bendiga. ');
  }

  /* Nieve */
  var capa = null;
  function ponerNieve() {
    if (capa || menosMov) return;
    capa = document.createElement('div');
    capa.className = 'nieve'; capa.setAttribute('aria-hidden', 'true');
    var h = '';
    for (var k = 0; k < 22; k++) {
      var x = Math.round(Math.random() * 100), t = 9 + Math.random() * 9, d = -Math.random() * 18, s = 4 + Math.random() * 5, dx = Math.round(Math.random() * 40 - 20);
      h += '<i style="left:' + x + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) + 'px;animation-duration:' + t.toFixed(1) + 's;animation-delay:' + d.toFixed(1) + 's;--dx:' + dx + 'px"></i>';
    }
    capa.innerHTML = h;
    document.body.appendChild(capa);
  }
  function quitarNieve() { if (capa) { capa.remove(); capa = null; } }

  /* Botón para la nieve */
  var ajustes = document.querySelector('.barra-ajustes');
  var btn = null;
  if (ajustes && !menosMov) {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'icon-btn tema-btn nieve-btn';
    btn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5M9 3.5l3 2 3-2M9 20.5l3-2 3 2M3.3 9.6l3.6.4 1.4-3.3M20.7 14.4l-3.6-.4-1.4 3.3M20.7 9.6l-3.6.4-1.4-3.3M3.3 14.4l3.6-.4 1.4 3.3"/></svg>';
    var sep = document.createElement('span'); sep.className = 'barra-sep'; sep.setAttribute('aria-hidden', 'true');
    ajustes.insertBefore(sep, ajustes.firstChild);
    ajustes.insertBefore(btn, ajustes.firstChild);
  }
  function pintarBtn() {
    if (!btn) return;
    var on = !!capa;
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', on ? 'Quitar la nieve' : 'Poner nieve');
  }
  if (btn) btn.onclick = function () {
    if (capa) { quitarNieve(); guardar('no'); } else { ponerNieve(); guardar('si'); }
    pintarBtn();
  };
  if (leer() !== 'no') ponerNieve();
  pintarBtn();
})();
