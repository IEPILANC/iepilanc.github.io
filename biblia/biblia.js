/* =========================================================
   IEPI LAN-C · Santa Biblia (Reina-Valera 1909, dominio público)
   Índice de libros, lectura por capítulo, búsqueda y citas.
   Direcciones: #JHN.3 (capítulo), #JHN.3.16 (versículo), #buscar=texto
   Los capítulos leídos quedan guardados en el teléfono para leer sin señal.
   ========================================================= */
(function () {
  'use strict';
  var V = '1';
  var $ = function (id) { return document.getElementById(id); };
  var raiz = document.documentElement;
  var LIBROS = [], POR_COD = {}, cache = {};
  var abierto = null, testamento = 'AT', actual = null, buscando = 0;

  /* ---------- Utilidades ---------- */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
  };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  var tToast = null;
  function avisar(t) { var el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(tToast); tToast = setTimeout(function () { el.hidden = true; }, 2200); }
  function cargarLibro(cod) {
    if (!cache[cod]) cache[cod] = fetch('datos/' + cod + '.json?v=' + V).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function (e) { delete cache[cod]; throw e; });
    return cache[cod];
  }

  /* ---------- Tamaño de letra ---------- */
  var tam = parseFloat(store.get('biblia-tam'));
  if (!(tam >= .8 && tam <= 1.8)) { var l = store.get('letra'); tam = l === 'muy-grande' ? 1.3 : l === 'grande' ? 1.15 : 1; }
  function aplicarTam() { raiz.style.setProperty('--tam', tam); $('menosBtn').disabled = tam <= .8; $('masBtn').disabled = tam >= 1.8; }
  function cambiarTam(d) { tam = Math.round(Math.min(1.8, Math.max(.8, tam + d)) * 100) / 100; store.set('biblia-tam', tam); aplicarTam(); avisar('Tamaño de letra: ' + Math.round(tam * 100) + '%'); }
  $('menosBtn').onclick = function () { cambiarTam(-.1); };
  $('masBtn').onclick = function () { cambiarTam(.1); };
  aplicarTam();

  /* ---------- Citas: "Juan 3:16", "1 Co 13", "sal 23" ---------- */
  function buscarLibro(txt) {
    var t = norm(txt).replace(/^(san|santo|el|la|libro de)\s+/, '').replace(/\./g, '').replace(/^(primera|primer|1ra|1a|i)\s+(de\s+)?/, '1 ').replace(/^(segunda|segundo|2da|2a|ii)\s+(de\s+)?/, '2 ').replace(/^(tercera|3ra|3a|iii)\s+(de\s+)?/, '3 ').replace(/\s+/g, ' ').trim();
    var sin = t.replace(/ /g, '');
    if (sin.length < 2) return null;
    for (var i = 0; i < LIBROS.length; i++) { var b = LIBROS[i]; if (norm(b.a).replace(/ /g, '') === sin) return b; }
    for (i = 0; i < LIBROS.length; i++) { b = LIBROS[i]; if (norm(b.n).replace(/ /g, '').indexOf(sin) === 0) return b; }
    if (sin === 'cantar' || sin === 'cantardeloscantares') return POR_COD.SOL;
    return null;
  }
  function leerCita(txt) {
    var m = String(txt).trim().match(/^(.+?)\s*(\d+)(?:\s*[:.,]\s*(\d+))?\s*$/);
    if (!m) { var b0 = buscarLibro(txt); return b0 ? { libro: b0, cap: 1 } : null; }
    var b = buscarLibro(m[1]);
    if (!b) return null;
    var c = +m[2];
    if (b.k === 1 && !m[3]) return { libro: b, cap: 1, vers: c };   // "Judas 3"
    if (c < 1 || c > b.k) return null;
    return { libro: b, cap: c, vers: m[3] ? +m[3] : null };
  }

  /* ---------- Vistas ---------- */
  function mostrar(v) {
    ['vistaIndice', 'vistaLectura', 'vistaBusqueda'].forEach(function (id) { $(id).hidden = id !== v; });
    var enLectura = v === 'vistaLectura';
    $('refFlecha').hidden = !enLectura;
    $('refBtn').disabled = !enLectura;
    $('volver').setAttribute('href', v === 'vistaIndice' ? '../' : '#');
    $('volver').setAttribute('aria-label', v === 'vistaIndice' ? 'Volver a la app' : 'Volver al índice de libros');
    if (!enLectura) { $('cabTitulo').textContent = 'Santa Biblia'; quitarSeleccion(); }
  }

  function dibujarIndice() {
    mostrar('vistaIndice');
    var u = store.get('biblia-ultimo'), p = u && u.split('.'), b = p && POR_COD[p[0]];
    $('seguir').hidden = !b;
    if (b) { $('seguirRef').textContent = b.n + ' ' + p[1]; $('seguir').onclick = function () { location.hash = b.c + '.' + p[1]; }; }
    $('tabAT').setAttribute('aria-selected', testamento === 'AT');
    $('tabNT').setAttribute('aria-selected', testamento === 'NT');
    var html = '';
    LIBROS.forEach(function (b) {
      if (b.t !== testamento) return;
      var ab = abierto === b.c;
      html += '<button type="button" class="libro" data-l="' + b.c + '" aria-expanded="' + ab + '" aria-label="' + esc(b.n) + ', ' + b.k + (b.k === 1 ? ' capítulo' : ' capítulos') + '">' + esc(b.n).replace(/^(\d) /, '$1\u00a0') + '<small>' + b.k + '</small></button>';
      if (ab) {
        var caps = '', act = actual && actual.libro.c === b.c ? actual.cap : 0;
        for (var c = 1; c <= b.k; c++) caps += '<a class="cap' + (c === act ? ' actual' : '') + '" href="#' + b.c + '.' + c + '" aria-label="' + esc(b.n) + ' capítulo ' + c + '">' + c + '</a>';
        html += '<div class="caps" id="caps-' + b.c + '"><p>Elige el capítulo de ' + esc(b.n) + '</p><div class="caps-grid">' + caps + '</div></div>';
      }
    });
    $('libros').innerHTML = html;
    $('libros').querySelectorAll('.libro').forEach(function (btn) {
      btn.onclick = function () {
        var cod = btn.dataset.l;
        if (POR_COD[cod].k === 1) { location.hash = cod + '.1'; return; }
        abierto = abierto === cod ? null : cod; dibujarIndice();
        var el = $('caps-' + cod); if (el) { var t = document.querySelector('[data-l="' + cod + '"]'); t.scrollIntoView({ block: 'nearest' }); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      };
    });
  }
  $('tabAT').onclick = function () { testamento = 'AT'; dibujarIndice(); };
  $('tabNT').onclick = function () { testamento = 'NT'; dibujarIndice(); };

  function dibujarCapitulo(b, cap, vers) {
    mostrar('vistaLectura');
    actual = { libro: b, cap: cap };
    $('cabTitulo').textContent = b.n + ' ' + cap;
    document.title = b.n + ' ' + cap + ' · Santa Biblia';
    $('capTitulo').textContent = b.k === 1 ? b.n : b.n + ' ' + cap;
    $('texto').innerHTML = '<div class="cargando">Cargando…</div>';
    store.set('biblia-ultimo', b.c + '.' + cap);
    var i = LIBROS.indexOf(b), ant = cap > 1 ? [b, cap - 1] : i > 0 ? [LIBROS[i - 1], LIBROS[i - 1].k] : null, sig = cap < b.k ? [b, cap + 1] : i < LIBROS.length - 1 ? [LIBROS[i + 1], 1] : null;
    [['ant', ant], ['sig', sig]].forEach(function (x) {
      var a = $(x[0]);
      if (x[1]) { a.href = '#' + x[1][0].c + '.' + x[1][1]; a.removeAttribute('aria-disabled'); a.querySelector('span').textContent = x[1][0].a + ' ' + x[1][1]; a.setAttribute('aria-label', (x[0] === 'ant' ? 'Capítulo anterior: ' : 'Capítulo siguiente: ') + x[1][0].n + ' ' + x[1][1]); }
      else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
    });
    cargarLibro(b.c).then(function (datos) {
      if (!actual || actual.libro !== b || actual.cap !== cap) return;
      var vs = datos[cap - 1] || [], html = '<p>';
      vs.forEach(function (t, k) { if (t) html += '<span class="v" id="v' + (k + 1) + '" data-v="' + (k + 1) + '"><sup>' + (k + 1) + '</sup>' + esc(t) + '</span> '; });
      $('texto').innerHTML = html + '</p>';
      if (vers) {
        var el = $('v' + vers);
        if (el) { el.classList.add('marca'); requestAnimationFrame(function () { var y = el.getBoundingClientRect().top + window.scrollY - 140; window.scrollTo(0, Math.max(0, y)); }); }
      } else window.scrollTo(0, 0);
    }).catch(function () {
      $('texto').innerHTML = '<div class="cargando">No se pudo cargar este capítulo. Revisa tu conexión e inténtalo de nuevo.</div>';
    });
    if (!vers) window.scrollTo(0, 0);
  }
  $('refBtn').onclick = function () { if (!actual) return; abierto = actual.libro.c; testamento = actual.libro.t; location.hash = ''; };

  /* ---------- Selección de versículos ---------- */
  function seleccion() { return Array.prototype.slice.call($('texto').querySelectorAll('.v.sel')); }
  function refSeleccion(sel) {
    var n = sel.map(function (s) { return +s.dataset.v; }), partes = [], ini = n[0], prev = n[0];
    for (var i = 1; i <= n.length; i++) {
      if (n[i] === prev + 1) { prev = n[i]; continue; }
      partes.push(ini === prev ? ini : ini + '-' + prev); ini = prev = n[i];
    }
    return actual.libro.n + ' ' + actual.cap + ':' + partes.join(', ');
  }
  function textoSeleccion() {
    var sel = seleccion();
    var t = sel.map(function (s) { return s.textContent.replace(/^\d+/, '').trim(); }).join(' ');
    return '«' + t + '» ' + refSeleccion(sel) + ' (RV1909)';
  }
  function actualizarAcciones() { var sel = seleccion(); $('acciones').hidden = !sel.length; if (sel.length) $('accRef').textContent = refSeleccion(sel); }
  function quitarSeleccion() { seleccion().forEach(function (s) { s.classList.remove('sel'); }); $('acciones').hidden = true; }
  $('texto').addEventListener('click', function (e) {
    var v = e.target.closest('.v'); if (!v) return;
    v.classList.remove('marca'); v.classList.toggle('sel'); actualizarAcciones();
  });
  $('cerrarSel').onclick = quitarSeleccion;
  function copiar(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, mal) { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy') ? ok() : mal(); } catch (e) { mal(e); } a.remove(); });
  }
  $('copiar').onclick = function () { copiar(textoSeleccion()).then(function () { avisar('Versículo copiado'); quitarSeleccion(); }, function () { avisar('No se pudo copiar'); }); };
  $('compartir').onclick = function () {
    var t = textoSeleccion();
    if (navigator.share) navigator.share({ text: t }).then(quitarSeleccion, function () {});
    else copiar(t).then(function () { avisar('Copiado: pégalo en WhatsApp u otra app'); quitarSeleccion(); });
  };

  /* ---------- Búsqueda ---------- */
  $('buscarBtn').onclick = function () {
    var f = $('buscador'), abrir = f.hidden;
    f.hidden = !abrir; $('buscarBtn').setAttribute('aria-expanded', abrir);
    if (abrir) $('q').focus();
  };
  $('buscador').onsubmit = function (e) {
    e.preventDefault();
    var q = $('q').value.trim(); if (!q) return;
    $('q').blur();
    var c = /\d/.test(q) ? leerCita(q) : null;
    if (c) { location.hash = c.libro.c + '.' + c.cap + (c.vers ? '.' + c.vers : ''); return; }
    location.hash = 'buscar=' + encodeURIComponent(q);
  };
  function buscar(q) {
    mostrar('vistaBusqueda');
    var f = $('buscador'); f.hidden = false; $('buscarBtn').setAttribute('aria-expanded', 'true'); if ($('q').value !== q) $('q').value = q;
    var nq = norm(q).replace(/\s+/g, ' ').trim(), id = ++buscando, max = 300, res = [], hechos = 0;
    if (nq.length < 3) { $('busNota').textContent = 'Escribe al menos 3 letras.'; $('resultados').innerHTML = ''; return; }
    $('resultados').innerHTML = '';
    $('busNota').textContent = 'Buscando «' + q + '»…';
    var b0 = buscarLibro(q);
    var pendientes = LIBROS.slice();
    function siguiente() {
      if (id !== buscando) return;
      var lote = pendientes.splice(0, 8);
      if (!lote.length) return terminar();
      Promise.all(lote.map(function (b) { return cargarLibro(b.c).then(function (d) { return [b, d]; }, function () { return [b, null]; }); })).then(function (lista) {
        if (id !== buscando) return;
        lista.forEach(function (x) {
          if (!x[1]) return;
          x[1].forEach(function (vs, ci) { vs.forEach(function (t, vi) { if (t && res.length < max && norm(t).indexOf(nq) !== -1) res.push([x[0], ci + 1, vi + 1, t]); }); });
        });
        hechos += lote.length;
        $('busNota').textContent = 'Buscando «' + q + '»… ' + Math.round(hechos / LIBROS.length * 100) + '%';
        siguiente();
      });
    }
    function marcar(t) {
      var n = norm(t), i = n.indexOf(nq); if (i < 0) return esc(t);
      return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + nq.length)) + '</mark>' + esc(t.slice(i + nq.length));
    }
    function terminar() {
      var html = '';
      if (b0) html += '<a class="res" href="#' + b0.c + '.1"><b>Libro</b><span>Abrir ' + esc(b0.n) + '</span></a>';
      res.forEach(function (r) { html += '<a class="res" href="#' + r[0].c + '.' + r[1] + '.' + r[2] + '"><b>' + esc(r[0].n) + ' ' + r[1] + ':' + r[2] + '</b><span>' + marcar(r[3]) + '</span></a>'; });
      $('resultados').innerHTML = html;
      $('busNota').textContent = res.length ? (res.length >= max ? 'Más de ' + max + ' versículos con «' + q + '». Se muestran los primeros ' + max + '; prueba con una frase más larga.' : res.length + (res.length === 1 ? ' versículo' : ' versículos') + ' con «' + q + '».') : 'No se encontró «' + q + '». Prueba con otra palabra (no importan las tildes).';
    }
    siguiente();
  }

  /* ---------- Rutas ---------- */
  function ruta() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h.indexOf('buscar=') === 0) return buscar(h.slice(7));
    $('buscador').hidden = true; $('buscarBtn').setAttribute('aria-expanded', 'false'); buscando++;
    var p = h.split('.'), b = POR_COD[(p[0] || '').toUpperCase()];
    if (b) {
      var c = Math.min(Math.max(parseInt(p[1], 10) || 1, 1), b.k);
      return dibujarCapitulo(b, c, parseInt(p[2], 10) || null);
    }
    if (h) { var cita = leerCita(h); if (cita) { location.replace('#' + cita.libro.c + '.' + cita.cap + (cita.vers ? '.' + cita.vers : '')); return; } }
    document.title = 'Santa Biblia · IEPI LAN-C';
    actual = actual || null;
    dibujarIndice();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', ruta);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') quitarSeleccion(); });

  fetch('datos/libros.json?v=' + V).then(function (r) { return r.json(); }).then(function (l) {
    LIBROS = l; l.forEach(function (b) { POR_COD[b.c] = b; });
    var u = store.get('biblia-ultimo'); if (u && POR_COD[u.split('.')[0]]) testamento = POR_COD[u.split('.')[0]].t;
    ruta();
  }).catch(function () { $('libros').innerHTML = '<div class="cargando">No se pudo cargar la Biblia. Revisa tu conexión.</div>'; });
})();
