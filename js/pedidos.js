/* =========================================================
   IEPI LAN-C · Pedidos de oración desde la app (Firebase)
   - El hermano envía su petición y elige: con nombre, sin nombre o privada.
   - Llega a "peticiones" (solo la leen los administradores y quien la envió).
   - El administrador la revisa en la sección Oración y la publica o la archiva.
     Al publicar se copia a "oracion_publica" solo lo que se puede mostrar.
   - Los hermanos ven los pedidos publicados (30 días) y tocan «Estoy orando».
   Firebase se carga solo al abrir Oración (o antes, en el teléfono del administrador).
   Reglas en herramientas/firestore.rules.
   ========================================================= */
(function () {
  'use strict';
  var U = window.App || {}, D = window.Datos || {};
  var $ = function (id) { return document.getElementById(id); };
  var esc = U.esc || function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var CONFIG = {
    apiKey: 'AIzaSyBz1npgxLp4CLcJYHJSmFUUTJ3UrdO8bno',
    authDomain: 'iepi-lanc-chat.firebaseapp.com',
    projectId: 'iepi-lanc-chat',
    storageBucket: 'iepi-lanc-chat.firebasestorage.app',
    messagingSenderId: '169341097532',
    appId: '1:169341097532:web:47e2ea5ea7708b1d22d539'
  };
  var DIAS_VISIBLE = 30, ESPERA_ENVIO = 60 * 1000;
  var F = null, db = null, yo = null, soyAdmin = false, carga = null;
  var store = D.store || { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* nada */ } } };

  function avisar(t) { if (U.avisar) U.avisar(t); }
  function hace(ms) {
    var min = Math.round((Date.now() - ms) / 60000);
    if (min < 60) return 'Hace ' + Math.max(1, min) + ' min';
    var h = Math.round(min / 60); if (h < 24) return 'Hace ' + h + (h === 1 ? ' hora' : ' horas');
    var d = Math.round(h / 24); return d === 1 ? 'Ayer' : 'Hace ' + d + ' días';
  }
  function ms(ts) { return ts && ts.toMillis ? ts.toMillis() : Date.now(); }

  /* ---------- Conexión ---------- */
  function conectar() {
    if (carga) return carga;
    carga = import('../chat/firebase-chat.js?v=1').then(function (mod) {
      F = mod;
      var app;
      try { app = F.initializeApp(CONFIG); } catch (e) { app = F.initializeApp(CONFIG, 'pedidos'); }
      try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
      catch (e) { db = F.initializeFirestore(app, {}); }
      var auth = F.getAuth(app);
      return new Promise(function (listo, falla) {
        var resuelto = false;
        F.onAuthStateChanged(auth, function (u) {
          if (!u) { F.signInAnonymously(auth).catch(function (e) { if (!resuelto) { resuelto = true; falla(e); } }); return; }
          yo = u.uid;
          if (!resuelto) { resuelto = true; listo(); }
        });
      });
    }).then(function () {
      escucharPublicos();
      return F.getDoc(F.doc(db, 'admins', yo)).then(function (s) { soyAdmin = s.exists(); }, function () { soyAdmin = false; });
    }).then(function () {
      store.set('oracion-admin', soyAdmin ? '1' : '');
      if (soyAdmin) iniciarAdmin();
    });
    carga.catch(function (e) { console.warn('Pedidos de oración:', e); carga = null; });
    return carga;
  }

  /* ---------- Pedidos publicados ---------- */
  var orados = {};
  try { orados = JSON.parse(store.get('pedidos-orados') || '{}') || {}; } catch (e) { orados = {}; }
  function escucharPublicos() {
    var q = F.query(F.collection(db, 'oracion_publica'), F.limit(60));
    F.onSnapshot(q, function (snap) {
      var lim = Date.now() - DIAS_VISIBLE * 864e5;
      var lista = snap.docs.map(function (d) { var x = d.data(); x.id = d.id; x.t = ms(x.creado); return x; })
        .filter(function (x) { return x.t >= lim; })
        .sort(function (a, b) { return b.t - a.t; });
      dibujarPublicos(lista);
    }, function (e) { console.warn(e); });
  }
  function dibujarPublicos(lista) {
    $('pedidosBox').hidden = !lista.length;
    $('pedidos').innerHTML = lista.map(function (x) {
      var ya = !!orados[x.id], n = x.orando || 0;
      return '<li class="pedido tarjeta"><p>' + esc(x.texto) + '</p>' +
        '<div class="pedido-pie"><span class="muted">' + (x.nombre ? '— ' + esc(x.nombre) : 'Un hermano/a pide oración') + ' · ' + hace(x.t) + '</span>' +
        '<button type="button" class="orando' + (ya ? ' hecho' : '') + '" data-id="' + esc(x.id) + '" aria-pressed="' + ya + '"' + (ya ? ' disabled' : '') + '>🙏 ' + (ya ? 'Orando' : 'Estoy orando') + (n ? ' · ' + n : '') + '</button></div></li>';
    }).join('');
    $('pedidos').querySelectorAll('.orando:not(.hecho)').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.id;
        b.disabled = true;
        orados[id] = 1; store.set('pedidos-orados', JSON.stringify(orados));
        F.getDoc(F.doc(db, 'oracion_publica', id)).then(function (s) {
          var n = (s.data() && s.data().orando) || 0;
          return F.updateDoc(F.doc(db, 'oracion_publica', id), { orando: n + 1 });
        }).then(function () {
          avisar('Gracias por orar. Dios te bendiga.');
        }, function () { delete orados[id]; store.set('pedidos-orados', JSON.stringify(orados)); b.disabled = false; avisar('No se pudo registrar. Inténtalo de nuevo.'); });
      };
    });
  }

  /* ---------- Enviar petición ---------- */
  var form = $('formPeticion'), texto = $('petTexto'), err = $('petError'), ok = $('petOk'), boton = $('petEnviar');
  try { var reg = JSON.parse(store.get('registro') || 'null'); if (reg && reg.nombre && !$('petNombre').value) $('petNombre').value = reg.nombre; } catch (e) { /* sin registro */ }
  texto.addEventListener('input', function () { err.hidden = true; texto.removeAttribute('aria-invalid'); ok.hidden = true; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = texto.value.trim();
    if (!t) { err.hidden = false; texto.setAttribute('aria-invalid', 'true'); texto.focus(); return; }
    var ultimo = +store.get('pedido-ultimo') || 0;
    if (Date.now() - ultimo < ESPERA_ENVIO) { avisar('Espera un momento antes de enviar otra petición.'); return; }
    var modo = (form.querySelector('input[name="petModo"]:checked') || {}).value || 'nombre';
    var nombre = $('petNombre').value.trim().slice(0, 60);
    boton.disabled = true; boton.querySelector('span').textContent = 'Enviando…';
    conectar().then(function () {
      return F.addDoc(F.collection(db, 'peticiones'), {
        uid: yo, nombre: nombre, texto: t.slice(0, 600), modo: modo, estado: 'pendiente', creado: F.serverTimestamp()
      });
    }).then(function () {
      store.set('pedido-ultimo', String(Date.now()));
      texto.value = '';
      var r0 = form.querySelector('input[name="petModo"][value="nombre"]'); if (r0) r0.checked = true;
      $('petOkTxt').textContent = modo === 'privada'
        ? '¡Recibimos tu petición! Es privada: solo la leerán el pastor y los encargados. Estaremos orando por ti.'
        : '¡Recibimos tu petición! Los encargados la revisarán antes de publicarla. Estaremos orando por ti.';
      ok.hidden = false;
    }, function (e2) {
      console.warn(e2);
      avisar('No se pudo enviar. Revisa tu conexión o usa WhatsApp.');
    }).then(function () { boton.disabled = false; boton.querySelector('span').textContent = 'Enviar petición'; });
  });

  /* ---------- Administrador ---------- */
  var MODOS = { nombre: 'Con su nombre', anonimo: 'Sin nombre', privada: 'Privada' };
  function iniciarAdmin() {
    $('adminPedidosBox').hidden = false;
    var q = F.query(F.collection(db, 'peticiones'), F.where('estado', '==', 'pendiente'), F.limit(100));
    F.onSnapshot(q, function (snap) {
      var lista = snap.docs.map(function (d) { var x = d.data(); x.id = d.id; x.t = ms(x.creado); return x; }).sort(function (a, b) { return b.t - a.t; });
      if (U.marcarPestana) U.marcarPestana('oracion', lista.length > 0);
      $('tAdminPed').textContent = 'Peticiones recibidas' + (lista.length ? ' (' + lista.length + ')' : '');
      $('adminPendientes').innerHTML = lista.length ? lista.map(function (x) {
        var priv = x.modo === 'privada';
        return '<div class="adm-ped' + (priv ? ' privada' : '') + '" data-id="' + esc(x.id) + '">' +
          '<div class="adm-cab"><b>' + esc(x.nombre || 'Sin nombre') + '</b><span class="adm-modo">' + esc(MODOS[x.modo] || x.modo) + '</span></div>' +
          '<small class="muted">' + hace(x.t) + '</small>' +
          (priv ? '<p class="adm-txt">' + esc(x.texto) + '</p>' : '<label class="solo-lector" for="ed-' + esc(x.id) + '">Texto para publicar</label><textarea class="entrada adm-ed" id="ed-' + esc(x.id) + '" maxlength="600" rows="3">' + esc(x.texto) + '</textarea>') +
          '<div class="adm-btns">' + (priv ? '' : '<button type="button" class="btn" data-acc="publicar">Publicar' + (x.modo === 'anonimo' ? ' sin nombre' : '') + '</button>') +
          '<button type="button" class="btn btn-sec" data-acc="archivar">' + (priv ? 'Ya la leí' : 'No publicar') + '</button></div></div>';
      }).join('') : '<p class="vacio-adm">No hay peticiones nuevas.</p>';
      $('adminPendientes').querySelectorAll('[data-acc]').forEach(function (b) {
        b.onclick = function () {
          var caja = b.closest('.adm-ped'), id = caja.dataset.id, x = lista.filter(function (y) { return y.id === id; })[0];
          if (!x) return;
          caja.querySelectorAll('button').forEach(function (z) { z.disabled = true; });
          var hecho;
          if (b.dataset.acc === 'publicar') {
            var t = (caja.querySelector('.adm-ed') || {}).value || x.texto;
            hecho = F.setDoc(F.doc(db, 'oracion_publica', id), { nombre: x.modo === 'anonimo' ? '' : (x.nombre || ''), texto: t.trim().slice(0, 600), creado: F.serverTimestamp(), orando: 0 })
              .then(function () { return F.updateDoc(F.doc(db, 'peticiones', id), { estado: 'publicada', revisado: F.serverTimestamp() }); })
              .then(function () { avisar('Petición publicada'); });
          } else {
            hecho = F.updateDoc(F.doc(db, 'peticiones', id), { estado: 'archivada', revisado: F.serverTimestamp() }).then(function () { avisar('Petición archivada'); });
          }
          hecho.catch(function (e) { console.warn(e); avisar('No se pudo guardar. Revisa la conexión o las reglas de Firebase.'); caja.querySelectorAll('button').forEach(function (z) { z.disabled = false; }); });
        };
      });
    }, function (e) { console.warn(e); $('adminPendientes').innerHTML = '<p class="vacio-adm">No se pudieron leer las peticiones. ¿Ya están publicadas las reglas nuevas en Firebase?</p>'; });

    F.onSnapshot(F.query(F.collection(db, 'oracion_publica'), F.limit(60)), function (snap) {
      var lista = snap.docs.map(function (d) { var x = d.data(); x.id = d.id; x.t = ms(x.creado); return x; }).sort(function (a, b) { return b.t - a.t; });
      $('adminPublicadas').innerHTML = lista.length ? lista.map(function (x) {
        return '<div class="adm-pub"><span>' + esc(x.texto.length > 90 ? x.texto.slice(0, 88) + '…' : x.texto) + '<small class="muted"> · ' + hace(x.t) + ' · 🙏 ' + (x.orando || 0) + '</small></span><button type="button" class="btn btn-sec" data-quitar="' + esc(x.id) + '">Quitar</button></div>';
      }).join('') : '<p class="vacio-adm">Aún no hay pedidos publicados.</p>';
      $('adminPublicadas').querySelectorAll('[data-quitar]').forEach(function (b) {
        b.onclick = function () {
          if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Quitar?'; setTimeout(function () { b.dataset.seguro = ''; b.textContent = 'Quitar'; }, 4000); return; }
          b.disabled = true;
          F.deleteDoc(F.doc(db, 'oracion_publica', b.dataset.quitar)).then(function () { avisar('Pedido quitado de la app'); }, function () { b.disabled = false; avisar('No se pudo quitar'); });
        };
      });
    });
  }

  /* ---------- Cuándo conectar ---------- */
  var panel = $('oracion');
  function siVisible() { if (panel && !panel.hidden) conectar(); }
  if (panel) new MutationObserver(siVisible).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  siVisible();
  /* En el teléfono del administrador se conecta igual (un poco después) para marcar las peticiones nuevas */
  if (store.get('oracion-admin') === '1') setTimeout(conectar, 2500);
})();
