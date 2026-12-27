/**
 * PORTAL dentro de la Terminal Tortuga. Es un script que se inyecta en el HTML de la tortuga
 * (ver src/app/jugar/tortuga/route.ts) y usa los ganchos que la tortuga expone:
 *   window.__tortuga        decir, decirHTML, chip, correr, guardar, dibujarJuego, extra...
 *   window.__comandoExtra   la tortuga le pasa cada línea; si devuelve una promesa, la maneja PORTAL
 *   window.__contar         la tortuga avisa contadores (reglas_viborita)
 *   window.__sprites        imágenes que la viborita dibuja en vez de cuadraditos
 *   window.__sonar          la viborita avisa comer/chocar/perder/ganar; si hay sonido propio, suena ese
 *   window.__alJuego        la viborita avisa abre/cierra/pausa/sigue (para la música de fondo)
 *   window.__alArrancar     se llama cuando termina el arranque de la terminal
 *
 * Los datos del chico y de su nivel llegan en window.__APP__ (lo arma el servidor desde el nivel).
 *
 * Comandos que suma, según las llaves del chico:
 *   preguntar <pedido>          PORTAL propone una regla o repregunta (cmd:preguntar)
 *   predigo <1-3 | texto>       predecir antes de usar la regla propuesta
 *   chispas                     cuántas preguntas quedan hoy
 *   crear sprite <cómo es>      PORTAL dibuja (herramienta:sprite)
 *   sprites                     los dibujos que hiciste
 *   cargar imagen viborita [n]  usa un dibujo en el juego (también: manzana)
 *   crear sonido <cómo suena>   PORTAL hace un efecto de sonido (herramienta:sonido)
 *   crear musica <cómo es>      PORTAL hace una música de fondo (herramienta:musica)
 *   sonidos                     los sonidos y músicas que hiciste
 *   escuchar sonido|musica [n]  volver a escuchar uno
 *   cargar sonido comer|chocar|perder|ganar [n]   usa un sonido en VIBORITA
 *   cargar musica [n]           música de fondo mientras jugás
 *   portal                      ayuda de estos comandos
 *   ir_nivel <n | id>           solo docentes: saltar de nivel para probar
 */
export const PORTAL_AI = String.raw`
(function () {
  var A = window.__APP__;
  if (!A) return;
  var T = function () { return window.__tortuga; };
  var tiene = function (k) { return A.desbloqueos.indexOf(k) >= 0; };
  var historial = [];
  var propuesta = null;
  var esperandoIntro = null;
  window.__sprites = window.__sprites || {};

  var css = document.createElement('style');
  css.textContent =
    '.portal{color:var(--ambar,#ffb000);text-shadow:0 0 6px #ffb00055}' +
    '.portal .tag{background:var(--ambar,#ffb000);color:#031a08;padding:0 5px;margin-right:8px;text-shadow:none}' +
    '.pcard{border:2px dashed var(--ambar,#ffb000);color:var(--ambar,#ffb000);padding:4px 10px;margin:4px 0}' +
    '.pcard .lab{background:var(--ambar,#ffb000);color:#031a08;padding:0 6px;text-shadow:none}' +
    '.pcard .grande{font-size:1.2em}' +
    '#pmetro{display:none;gap:8px;flex-wrap:wrap;padding:2px 0}' +
    '#pmetro span{border:2px solid #ffb00066;color:#ffb00088;padding:0 8px}' +
    '#pmetro span.on{background:var(--ambar,#ffb000);border-color:var(--ambar,#ffb000);color:#031a08}' +
    '.spr{display:flex;gap:12px;align-items:center}' +
    '.spr canvas,.spr img{width:96px;height:96px;image-rendering:pixelated;border:1px solid var(--ambar,#ffb000);' +
    'background:repeating-conic-gradient(#0a2a12 0 25%,#06180b 0 50%) 0 0/16px 16px}' +
    '@keyframes ptiembla{0%{transform:translate(3px,-2px);filter:hue-rotate(60deg) brightness(1.4)}100%{transform:translate(-3px,2px)}}' +
    '.ptiembla{animation:ptiembla .12s steps(2) 8}';
  document.head.appendChild(css);

  // ---------- Hablar ----------
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var espera = function (ms) { return new Promise(function (r) { setTimeout(r, quieto ? 0 : ms); }); };
  function texto(s) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return A.vars[k] != null ? A.vars[k] : m; }); }
  async function portal(s) {
    s = texto(s);
    var d = T().decirHTML('<span class="tag">PORTAL</span><span></span>', 'portal');
    var sp = d.lastChild;
    if (quieto) { sp.textContent = s; return; }
    for (var i = 0; i < s.length; i += 2) { sp.textContent = s.slice(0, i + 2); await espera(18); }
    sp.parentNode.parentNode.scrollTop = 1e9;
    await espera(200);
  }
  function pista(s) {
    var t = T();
    t.decirHTML(t.esc(texto(s)).replace(/\[\[(.+?)\]\]/g, function (m, c) { return t.chip(c.replace(/&lt;.*?&gt;/g, '').trim()) + (c.indexOf('&lt;') >= 0 ? ' ' + c.slice(c.indexOf('&lt;')) : ''); }), 'tenue');
  }
  function tarjeta(titulo, lineas) {
    var t = T();
    t.decirHTML('<div class="pcard"><span class="lab">' + t.esc(titulo) + '</span>' + lineas.map(function (l) { return '<div>' + l + '</div>'; }).join('') + '</div>', 'portal');
  }
  function api(url, cuerpo) {
    return fetch(url, { method: 'POST', credentials: 'same-origin', body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, mensaje: 'Algo falló. Probá de nuevo.' }; }); })
      .catch(function () { return { ok: false, mensaje: 'Sin conexión. Probá de nuevo.' }; });
  }
  function contar(nombre) {
    return api('/api/progreso', { tipo: 'contador', nombre: nombre, delta: 1 }).then(function (r) {
      if (r && r.subio) {
        T().decir('═══════════════════════════════', 'descubre');
        T().decir('*** ¡SUBISTE DE NIVEL! Algo está cambiando en la terminal... ***', 'descubre');
        setTimeout(function () { location.reload(); }, 2500);
      }
      return r;
    });
  }
  window.__contar = function (nombre) { contar(nombre); };
  function barraChispas() {
    var n = A.chispas, max = A.chispasMax || 20, llenas = Math.round((n / max) * 10);
    return 'CHISPAS ' + '■'.repeat(llenas) + '□'.repeat(10 - llenas) + ' ' + n + '/' + max;
  }

  // ---------- Pedidómetro (misma lógica que src/game/pedidometro.ts) ----------
  function normalizar(t) {
    return ' ' + t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/^\s*(preguntar|crear\s+(sprite|sonido|musica))\s+/, '').replace(/[^a-z0-9ñ ]+/g, ' ') + ' ';
  }
  function medir(pedido, partes) {
    var t = normalizar(pedido);
    var r = partes.map(function (p) {
      var on = p.pistas.some(function (x) { return /^\d$/.test(x) ? /\d/.test(t) : t.indexOf(x.length <= 3 ? ' ' + x + ' ' : x) >= 0; });
      return { p: p, on: on };
    });
    return { partes: r, faltan: r.filter(function (x) { return !x.on; }).map(function (x) { return x.p; }) };
  }
  var metro = null;
  function armarMetro() {
    var t = T(); if (!t || metro) return;
    metro = document.createElement('div'); metro.id = 'pmetro';
    t.linea.parentNode.insertBefore(metro, t.linea);
    t.entrada.addEventListener('input', function () {
      var v = t.entrada.value, partes = null;
      if (/^\s*preguntar\s/i.test(v) && A.pedidometro) partes = A.pedidometro;
      else if (/^\s*crear\s+sprite\s/i.test(v) && tiene('herramienta:sprite')) partes = A.recetaDibujos;
      else if (/^\s*crear\s+(sonido|musica|música)\s/i.test(v) && (tiene('herramienta:sonido') || tiene('herramienta:musica'))) partes = A.recetaSonidos;
      if (!partes) { metro.style.display = 'none'; return; }
      var m = medir(v, partes);
      metro.style.display = 'flex';
      metro.innerHTML = m.partes.map(function (x) { return '<span class="' + (x.on ? 'on' : '') + '">' + x.p.etiqueta + '</span>'; }).join('');
    });
    t.entrada.addEventListener('keydown', function (e) { if (e.key === 'Enter') metro.style.display = 'none'; });
  }

  // ---------- Sprites ----------
  function cargarImagen(url) {
    return new Promise(function (res) {
      var img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = function () {
        var S = 64, c = document.createElement('canvas'); c.width = S; c.height = S;
        var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(img, 0, 0, S, S);
        try {
          var d = x.getImageData(0, 0, S, S), p = d.data;
          var blanco = function (i) { return p[i + 3] > 0 && p[i] > 225 && p[i + 1] > 225 && p[i + 2] > 225; };
          var visto = new Uint8Array(S * S), pila = [];
          for (var k = 0; k < S; k++) pila.push(k, (S - 1) * S + k, k * S, k * S + S - 1);
          while (pila.length) {
            var q = pila.pop(); if (visto[q]) continue; visto[q] = 1;
            if (!blanco(q * 4)) continue;
            p[q * 4 + 3] = 0;
            var cx = q % S, cy = (q / S) | 0;
            if (cx > 0) pila.push(q - 1); if (cx < S - 1) pila.push(q + 1); if (cy > 0) pila.push(q - S); if (cy < S - 1) pila.push(q + S);
          }
          x.putImageData(d, 0, 0);
        } catch (e) { /* sin CORS: queda con fondo */ }
        res(c);
      };
      img.onerror = function () { res(null); };
      img.src = url;
    });
  }
  async function aplicarSprites() {
    var s = (T().extra.sprites) || {};
    for (var k in s) { var c = await cargarImagen(s[k]); if (c) window.__sprites[k] = c; }
    T().dibujarJuego();
  }
  function lista() { return A.misSprites; }


  // ---------- Sonidos y música ----------
  var EVENTOS = ['comer', 'chocar', 'perder', 'ganar'];
  var cacheAudio = {};
  var musica = null;
  function misSonidos() { return A.misSonidos || (A.misSonidos = []); }
  function misMusicas() { return A.misMusicas || (A.misMusicas = []); }
  function silencio() { return T().extra.sonido === false; } // "sonido no" apaga todo
  function tocar(url, volumen) {
    if (!url) return false;
    try {
      var a = cacheAudio[url] || (cacheAudio[url] = new Audio(url));
      a.volume = volumen || 0.8; a.currentTime = 0;
      var pr = a.play(); if (pr && pr.catch) pr.catch(function () {});
      return true;
    } catch (e) { return false; }
  }
  window.__sonar = function (evento) {
    var s = (T().extra.sonidos) || {};
    if (!s[evento] || silencio()) return false;
    return tocar(s[evento], 0.8);
  };
  window.__alJuego = function (que) {
    var url = T().extra.musica;
    if (que === 'cierra' || que === 'pausa' || !url || silencio()) { if (musica) musica.pause(); return; }
    if (!musica || musica.dataset.url !== url) { if (musica) musica.pause(); musica = new Audio(url); musica.loop = true; musica.volume = 0.35; musica.dataset.url = url; }
    var pr = musica.play(); if (pr && pr.catch) pr.catch(function () {});
  };
  function filaAudio(tipo, i, a) {
    var t = T(), cmd = 'escuchar ' + tipo + ' ' + (i + 1);
    t.decirHTML('<div>' + t.chip(cmd) + ' ▶ #' + (i + 1) + ' · ' + t.esc(a.pedido) + '</div>', 'portal');
  }
  async function crearAudio(tipo, pedido) {
    var t = T(), esMusica = tipo === 'musica';
    if (!tiene('herramienta:' + tipo)) { await portal(esMusica ? 'Todavía no sé hacer música. Seguí avanzando y vas a ver.' : 'Todavía no sé hacer sonidos. Seguí avanzando y vas a ver.'); return; }
    if (!pedido) { pista(esMusica ? 'Contame cómo es: [[crear musica alegre y rapida, retro de 8 bits]]' : 'Contame cómo suena: [[crear sonido un mordisco corto y gracioso, agudo]]'); return; }
    var m = medir(pedido, esMusica ? A.recetaSonidos.filter(function (p) { return p.id !== 'que'; }) : A.recetaSonidos);
    if (m.faltan.length >= 2) {
      tarjeta('PEDIDÓMETRO', [m.partes.map(function (x) { return (x.on ? '■ ' : '□ ') + x.p.etiqueta; }).join('   ')]);
      await portal('Un sonido no se ve, así que lo tenés que describir bien. ' + m.faltan[0].pregunta);
      pista('Volvé a escribir el pedido con más detalles. Tip: flecha arriba trae lo que escribiste.');
      return;
    }
    var lista_ = esMusica ? misMusicas() : misSonidos();
    var anterior = lista_[lista_.length - 1];
    var base = esMusica ? 'PORTAL está componiendo' : 'PORTAL está grabando';
    var esperando = t.decir(base, 'portal'); var pts = 0;
    var iv = setInterval(function () { esperando.textContent = base + '.'.repeat(1 + (pts++ % 3)); }, 400);
    var r = await api('/api/assets', { tipo: tipo, prompt: pedido.slice(0, 300), versionDe: anterior ? anterior.id : undefined });
    clearInterval(iv); esperando.remove();
    if (!r.ok || !r.url) { await portal(r.mensaje || 'No me salió. Probá de nuevo.'); return; }
    lista_.push({ id: r.id, url: r.url, pedido: pedido });
    var n = lista_.length;
    filaAudio(tipo, n - 1, lista_[n - 1]);
    if (!silencio()) tocar(r.url, esMusica ? 0.5 : 0.8);
    if (anterior) {
      contar('assets_iterados');
      await portal('¿Cuál te gusta más, el #' + (n - 1) + ' o el #' + n + '? ¿Qué cambió por lo que pediste distinto?');
      t.decirHTML(t.chip('escuchar ' + tipo + ' ' + (n - 1)) + '   ' + t.chip('escuchar ' + tipo + ' ' + n), 'portal');
    } else await portal('¡Listo! ¿Suena como lo imaginaste? Si no, cambiá UNA cosa del pedido y probá de nuevo.');
    if (esMusica) pista('Para ponerla de fondo en tu juego: [[cargar musica]]');
    else pista('Para usarlo en tu juego: [[cargar sonido comer]] (también chocar, perder o ganar)');
  }
  async function cargarAudio(args) {
    var t = T(), ex = t.extra;
    if (args[0] === 'musica' || args[0] === 'música') {
      var nm = Number(args[1]) || misMusicas().length, mu = misMusicas()[nm - 1];
      if (!mu) { await portal('Todavía no hay una música #' + nm + '. Creá una con crear musica.'); return; }
      var nueva = !ex.musica; ex.musica = mu.url; t.guardar();
      if (nueva) contar('sonidos_en_juego');
      t.decir('Tu juego ahora tiene de fondo la música #' + nm + '.', 'ok');
      if (t.V) window.__alJuego('abre'); else pista('Abrí el juego para escucharla: [[juego viborita]]');
      return;
    }
    var ev = args[1], n = Number(args[2]) || misSonidos().length;
    if (EVENTOS.indexOf(ev) < 0) { pista('¿Cuándo tiene que sonar? [[cargar sonido comer]] [[cargar sonido chocar]] [[cargar sonido perder]] [[cargar sonido ganar]]'); return; }
    var so = misSonidos()[n - 1];
    if (!so) { await portal('Todavía no hay un sonido #' + n + '. Creá uno con crear sonido.'); return; }
    ex.sonidos = ex.sonidos || {};
    var primera = !ex.sonidos[ev]; ex.sonidos[ev] = so.url; t.guardar();
    if (primera) contar('sonidos_en_juego');
    var cuando = { comer: 'cuando come una manzana', chocar: 'cuando choca', perder: 'cuando pierde una vida', ganar: 'cada 10 puntos' }[ev];
    t.decir('Ahora suena el sonido #' + n + ' ' + cuando + '.', 'ok');
    if (!t.V) pista('Abrí el juego para probarlo: [[juego viborita]]');
  }
  function listarAudios() {
    var t = T();
    if (!misSonidos().length && !misMusicas().length) { t.decir('Todavía no hiciste sonidos.', 'tenue'); return; }
    if (misSonidos().length) { t.decir('SONIDOS:', 'descubre'); misSonidos().forEach(function (a, i) { filaAudio('sonido', i, a); }); }
    if (misMusicas().length) { t.decir('MÚSICAS:', 'descubre'); misMusicas().forEach(function (a, i) { filaAudio('musica', i, a); }); }
    var ex = t.extra, s = ex.sonidos || {};
    var puestos = EVENTOS.filter(function (e) { return s[e]; });
    if (puestos.length || ex.musica) t.decir('En tu juego: ' + puestos.join(', ') + (ex.musica ? (puestos.length ? ' y ' : '') + 'música de fondo' : ''), 'tenue');
  }
  function escuchar(args) {
    var esMusica = args[0] === 'musica' || args[0] === 'música';
    var l = esMusica ? misMusicas() : misSonidos(), n = Number(args[1]) || l.length, a = l[n - 1];
    if (!a) { T().decir('No hay ' + (esMusica ? 'una música' : 'un sonido') + ' #' + n + '.', 'tenue'); return; }
    tocar(a.url, esMusica ? 0.5 : 0.8);
  }

  // ---------- Comandos ----------
  async function preguntar(pedido) {
    if (!pedido) { pista('¿Qué le querés pedir? Por ejemplo: [[preguntar que vaya un poco más rápido cada vez que come una manzana]]'); return; }
    if (A.chispas <= 0) { await portal('Se me terminaron las chispas por hoy. ¡Mañana seguimos!'); return; }
    var t = T(); var pensando = t.decir('PORTAL está pensando...', 'portal');
    var r = await api('/api/portal', { pedido: pedido, historial: historial.slice(-6) });
    pensando.remove();
    if (!r.ok) { await portal(r.mensaje || 'Algo falló. Probá de nuevo.'); return; }
    A.chispas = r.chispas;
    historial.push({ rol: 'chico', texto: pedido });
    if (r.texto) await portal(r.texto);
    if (r.repregunta) {
      var rp = r.repregunta;
      if (rp.interpretaciones && rp.interpretaciones.length) {
        tarjeta('PODRÍA SER...', rp.interpretaciones.map(function (s, i) { return 'ABC'[i] + ' · ' + t.esc(s); }));
      }
      await portal(rp.pregunta);
      historial.push({ rol: 'portal', texto: (r.texto ? r.texto + ' ' : '') + rp.pregunta });
      pista('Contestale con [[preguntar]] y lo que quieras.');
    }
    if (r.propuesta) {
      propuesta = r.propuesta;
      historial.push({ rol: 'portal', texto: 'Propuse la regla: ' + propuesta.regla });
      tarjeta('REGLA PROPUESTA', [
        '<span class="grande">' + t.esc(propuesta.regla) + '</span>',
        '<span class="tenue">' + t.esc(propuesta.explicacion || '') + '</span>',
      ]);
      await portal('Todavía no la agregué. Primero: ¿qué creés que va a pasar?');
      if (propuesta.opciones && propuesta.opciones.length) {
        t.decirHTML(propuesta.opciones.map(function (o, i) { return t.chip('predigo ' + (i + 1)) + ' ' + t.esc(o); }).join('<br>'), 'portal');
      } else {
        pista('Escribí [[predigo <lo que creés que va a pasar>]]');
      }
    }
    if (!r.texto && !r.repregunta && !r.propuesta) await portal('Mmm, no sé qué decir. ¿Me lo pedís de otra forma?');
    t.decir(barraChispas(), 'tenue');
  }

  async function predigo(arg) {
    if (!propuesta) { await portal('Todavía no te propuse nada. Pedime algo con preguntar.'); return; }
    var txt = arg;
    if (/^[1-3]$/.test(arg) && propuesta.opciones) txt = propuesta.opciones[Number(arg) - 1];
    if (!txt) { pista('Decime qué creés que va a pasar: [[predigo 1]]'); return; }
    propuesta.prediccion = txt;
    contar('predicciones');
    await portal('Anotado: "' + txt + '". Ahora escribila vos, con regla adelante:');
    T().decir('regla ' + propuesta.regla, 'tenue');
    await portal('Después jugá y fijate si pasó lo que dijiste. Si no te gusta, pedime cambiar UNA sola cosa.');
  }

  async function crearSprite(pedido) {
    var t = T();
    if (!tiene('herramienta:sprite')) { await portal('Todavía no sé dibujar. Seguí avanzando y vas a ver.'); return; }
    if (!pedido) { pista('Contame cómo es: [[crear sprite una viborita verde con anteojos, pixel art]]'); return; }
    var m = medir(pedido, A.recetaDibujos);
    // Las pistas son una lista cerrada de palabras (no conocen "cowboy" ni "unicornio"): solo frenamos
    // pedidos cortos (menos de 4 palabras) a los que además les faltan 2 o más partes.
    var palabras = normalizar(pedido).trim().split(/\s+/).filter(Boolean).length;
    if (palabras < 4 && m.faltan.length >= 2) {
      tarjeta('PEDIDÓMETRO', [m.partes.map(function (x) { return (x.on ? '■ ' : '□ ') + x.p.etiqueta; }).join('   ')]);
      await portal('Si me lo pedís así, voy a tener que adivinar mucho. ' + m.faltan[0].pregunta);
      pista('Volvé a escribir el pedido con más detalles. Tip: flecha arriba trae lo que escribiste.');
      return;
    }
    var anterior = lista()[lista().length - 1];
    var esperando = t.decir('PORTAL está dibujando', 'portal'); var pts = 0;
    var iv = setInterval(function () { esperando.textContent = 'PORTAL está dibujando' + '.'.repeat(1 + (pts++ % 3)); }, 400);
    var r = await api('/api/assets', { tipo: 'sprite', prompt: pedido.slice(0, 300), versionDe: anterior ? anterior.id : undefined });
    clearInterval(iv); esperando.remove();
    if (!r.ok || !r.url) { await portal(r.mensaje || 'No me salió. Probá de nuevo.'); return; }
    lista().push({ id: r.id, url: r.url, pedido: pedido });
    var c = await cargarImagen(r.url);
    var d = t.decirHTML('<div class="spr"><span class="slot"></span><span>#' + lista().length + ' · ' + t.esc(pedido) + '</span></div>', 'portal');
    if (c) d.querySelector('.slot').appendChild(c);
    if (anterior) { contar('assets_iterados'); await portal('¿Es mejor que el #' + (lista().length - 1) + '? ¿Qué cambió por lo que pediste distinto?'); }
    else await portal('¡Listo! ¿Es como lo imaginaste? Si no, cambiá UNA cosa del pedido y probá de nuevo.');
    pista('Para usarlo en tu juego: [[cargar imagen viborita]] o [[cargar imagen manzana]]');
  }

  async function cargarEnJuego(args) {
    var que = args[1], n = Number(args[2]) || lista().length;
    if (args[0] !== 'imagen' || (que !== 'viborita' && que !== 'manzana')) { pista('Probá: [[cargar imagen viborita]] o [[cargar imagen manzana]]'); return; }
    var s = lista()[n - 1];
    if (!s) { await portal('Todavía no hay un dibujo #' + n + '. Creá uno con crear sprite.'); return; }
    var c = await cargarImagen(s.url);
    if (!c) { await portal('No pude cargar ese dibujo.'); return; }
    window.__sprites[que] = c;
    var ex = T().extra; ex.sprites = ex.sprites || {}; ex.sprites[que] = s.url;
    T().guardar(); T().dibujarJuego();
    T().decir('Ahora la ' + que + ' usa el dibujo #' + n + '.', 'ok');
    if (!T().V) pista('Abrí el juego para verlo: [[juego viborita]]');
  }

  function ayudaPortal() {
    var t = T(), filas = [];
    if (tiene('cmd:preguntar')) filas.push(['preguntar que vaya un poco más rápido cada vez que come una manzana', 'le pedís una idea a PORTAL']);
    if (tiene('cmd:preguntar')) filas.push(['chispas', 'cuántas preguntas te quedan hoy']);
    if (tiene('herramienta:sprite')) {
      filas.push(['crear sprite una viborita verde con anteojos, pixel art', 'PORTAL dibuja']);
      filas.push(['sprites', 'tus dibujos']);
      filas.push(['cargar imagen viborita', 'usá tu último dibujo en el juego']);
    }
    if (tiene('herramienta:sonido')) {
      filas.push(['crear sonido un mordisco corto y gracioso, agudo', 'PORTAL hace un sonido']);
      filas.push(['sonidos', 'tus sonidos y músicas']);
      filas.push(['cargar sonido comer', 'que suene al comer (también chocar, perder, ganar)']);
    }
    if (tiene('herramienta:musica')) {
      filas.push(['crear musica alegre y rapida, retro de 8 bits', 'PORTAL hace una música']);
      filas.push(['cargar musica', 'música de fondo en tu juego']);
    }
    if (A.rol === 'docente') filas.push(['ir_nivel 8', 'docente: saltar a un nivel (0 a ' + (A.niveles - 1) + ')']);
    if (!filas.length) { t.decir('PORTAL todavía está dormida.', 'tenue'); return; }
    t.decir('COMANDOS DE PORTAL:', 'descubre');
    filas.forEach(function (f) { t.decirHTML('<div class="ayuda-fila"><span>' + t.chip(f[0]) + '</span><span class="tenue">' + t.esc(f[1]) + '</span></div>'); });
  }

  // Palabras de PORTAL que la tortuga usa para sugerir correcciones cuando el chico las escribe mal.
  window.__palabrasExtra = function () {
    var p = ['portal'];
    if (tiene('modo:ai')) {
      if (tiene('cmd:preguntar')) p.push('preguntar', 'chispas');
      if (tiene('herramienta:sprite')) p.push('sprites');
    }
    return p;
  };

  window.__comandoExtra = function (src) {
    if (esperandoIntro) { var r = esperandoIntro; esperandoIntro = null; r(src.trim()); return Promise.resolve(); }
    var m = src.trim().match(/^(\S+)\s*([\s\S]*)$/); if (!m) return null;
    var cmd = m[1].toLowerCase(), resto = m[2].trim(), args = resto.split(/\s+/);
    if (cmd === 'portal') return Promise.resolve(ayudaPortal());
    if (cmd === 'ir_nivel' && A.rol === 'docente') {
      return api('/api/nivel', { nivel: resto }).then(function (r) {
        if (!r.ok) { T().decir(r.mensaje || 'No pude.', 'error'); return; }
        T().decir('Te llevé a ' + r.nivel + '. Recargando...', 'descubre'); setTimeout(function () { location.reload(); }, 800);
      });
    }
    if (!tiene('modo:ai')) return null;
    if (cmd === 'preguntar' && tiene('cmd:preguntar')) return preguntar(resto);
    if (cmd === 'predigo') return predigo(resto);
    if (cmd === 'chispas') { T().decir(barraChispas(), 'portal'); return Promise.resolve(); }
    if (cmd === 'crear' && /^sprite\b/i.test(resto)) return crearSprite(resto.replace(/^sprite\s*/i, ''));
    if (cmd === 'crear' && /^sonido\b/i.test(resto)) return crearAudio('sonido', resto.replace(/^sonido\s*/i, ''));
    if (cmd === 'crear' && /^m[uú]sica\b/i.test(resto)) return crearAudio('musica', resto.replace(/^m[uú]sica\s*/i, ''));
    if (cmd === 'sonidos' || cmd === 'musicas') { listarAudios(); return Promise.resolve(); }
    if (cmd === 'escuchar') { escuchar(args); return Promise.resolve(); }
    if (cmd === 'sprites') {
      var t = T();
      if (!lista().length) { t.decir('Todavía no hiciste dibujos.', 'tenue'); return Promise.resolve(); }
      lista().forEach(function (s, i) {
        var d = t.decirHTML('<div class="spr"><span class="slot"></span><span>#' + (i + 1) + ' · ' + t.esc(s.pedido) + '</span></div>', 'portal');
        cargarImagen(s.url).then(function (c) { if (c) d.querySelector('.slot').appendChild(c); });
      });
      return Promise.resolve();
    }
    if (cmd === 'cargar' && /^(sonido|musica|música)$/.test(args[0])) return cargarAudio(args);
    if (cmd === 'cargar') return cargarEnJuego(args);
    return null;
  };

  // ---------- Intro guionada del nivel (src/game/guion) ----------
  async function efecto(e) {
    var t = T();
    if (e === 'glitch') {
      document.body.classList.remove('ptiembla'); void document.body.offsetWidth; document.body.classList.add('ptiembla');
      var ls = [];
      for (var i = 0; i < 3; i++) { ls.push(t.decir(Array.from({ length: 40 }, function () { return '▓▒░█#@%'[Math.random() * 7 | 0]; }).join(''), 'portal')); await espera(140); }
      await espera(300); ls.forEach(function (x) { x.remove(); });
    } else if (e === 'portal') {
      var fr = ['        .', '       (*)', '      ( . )\n     (  *  )\n      ( . )', '     .-~~~-.\n    (  . .  )\n   (  ( * )  )\n    (  \' \'  )\n     \'-~~~-\'',
        '   .-~~~~~~~-.\n  ( .-~~~~~-. )\n ( (  P O R  ) )\n ( (  T A L  ) )\n  ( \'-~~~~~-\' )\n   \'-~~~~~~~-\''];
      var d = t.decir('', 'portal'); d.style.whiteSpace = 'pre';
      for (var k = 0; k < fr.length; k++) { d.textContent = fr[k]; await espera(260); }
    } else if (e === 'chispas') {
      t.decir(barraChispas(), 'portal');
    } else if (e === 'pitido') { t.tono([[988, .05]]); }
  }
  async function reproducirIntro(pasos) {
    var t = T();
    for (var i = 0; i < pasos.length; i++) {
      var p = pasos[i];
      if (p.tipo === 'portal') await portal(p.texto);
      else if (p.tipo === 'terminal') { if (p.estilo === 'pista') pista(p.texto); else t.decir(texto(p.texto), p.estilo === 'alerta' ? 'error' : p.estilo === 'logro' ? 'descubre' : p.estilo === 'tenue' ? 'tenue' : 'ok'); await espera(150); }
      else if (p.tipo === 'tarjeta') { tarjeta(texto(p.titulo), p.lineas.map(function (l) { return t.esc(texto(l)); })); await espera(300); }
      else if (p.tipo === 'efecto') await efecto(p.efecto);
      else if (p.tipo === 'contar') contar(p.contador);
      else if (p.tipo === 'esperar') {
        var sug = texto(p.sugerencia);
        t.poner(sug);
        var v = await new Promise(function (r) { esperandoIntro = r; });
        if (p.guardarEn) A.vars[p.guardarEn] = (p.libre && v) ? v.replace(/^(me llamo|soy)\s+/i, '').split(/\s+/).slice(0, 2).join(' ').slice(0, 18) : sug;
      } else if (p.tipo === 'elegir') {
        t.decirHTML(p.opciones.map(function (o, k) { return t.chip(String(k + 1)) + ' ' + t.esc(texto(o.texto)); }).join('<br>'), 'portal');
        var elegido = await new Promise(function (r) { esperandoIntro = r; });
        var n = Math.max(1, Math.min(p.opciones.length, parseInt(elegido, 10) || 1));
        if (p.guardarEn) A.vars[p.guardarEn] = p.opciones[n - 1].texto;
        await portal(p.opciones[n - 1].respuesta);
      }
    }
    contar('intro:' + A.nivel);
  }

  window.__alArrancar = async function () {
    armarMetro();
    await aplicarSprites();
    if (A.intro && A.intro.length) { await espera(600); await reproducirIntro(A.intro); }
    else if (tiene('modo:ai')) pista('PORTAL está despierta. Escribí [[portal]] para ver lo que podés pedirle.');
  };
})();
`;
