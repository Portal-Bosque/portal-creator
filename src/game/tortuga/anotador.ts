/**
 * El anotador dentro de la Terminal Tortuga. Es un script que se inyecta en el HTML de la tortuga
 * (ver src/app/jugar/tortuga/route.ts), después de PORTAL, y usa los mismos ganchos que él:
 *   window.__tortuga       decir, decirHTML, chip, esc
 *   window.__comandoExtra  se encadena con el que ya haya (PORTAL): si no es un comando de notas, le pasa la línea
 *   window.__alArrancar    se encadena para sugerir el anotador al empezar
 *
 * Las notas viven en el servidor (/api/notas), por usuario, así que se ven en todas las clases.
 * Está disponible desde el nivel 0: anotar no es un premio, es una ayuda para aprender.
 *
 * Comandos:
 *   nota <texto>          guarda una nota
 *   nota                  abre el anotador
 *   notas                 abre el anotador y las lista en la terminal
 *   borrar_nota <n>       borra la nota n (también: borrar nota n)
 *   exportar_notas [txt]  descarga las notas (Markdown, o texto plano con txt)
 * También: la tecla F3 o el botón "Notas" de la barra de arriba.
 */
export const ANOTADOR = String.raw`
(function () {
  var T = function () { return window.__tortuga; };
  var notas = [];
  var cargadas = false;
  var editando = null;

  var css = document.createElement('style');
  css.textContent =
    '.notas-ventana{display:none}' +
    'body.ver-notas .notas-ventana{display:flex}' +
    'body.ver-notas .pantalla-ventana{display:none}' +
    '.notas-cuerpo{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px 12px 10px}' +
    '.notas-lista{flex:1;min-height:0;overflow-y:auto;scrollbar-color:var(--fosforo-tenue) transparent}' +
    '.nota{border-bottom:1px dashed var(--fosforo-tenue);padding:4px 0}' +
    '.nota .meta{color:var(--fosforo-tenue)}' +
    '.nota .txt{white-space:pre-wrap;word-break:break-word}' +
    '.notas-cuerpo textarea{font:inherit;color:var(--fosforo);background:var(--fondo);border:2px solid var(--fosforo-tenue);' +
    'padding:4px 8px;resize:none;height:4.6em;width:100%}' +
    '.notas-cuerpo textarea:focus{outline:none;border-color:var(--fosforo)}' +
    '.notas-acciones{display:flex;gap:8px 16px;flex-wrap:wrap}' +
    '.nbtn{font:inherit;color:var(--fosforo);background:none;border:none;padding:0;cursor:pointer;text-decoration:underline dotted var(--fosforo-tenue);text-underline-offset:3px}' +
    '.nbtn:hover,.nbtn:focus-visible{background:var(--fosforo);color:var(--fondo);outline:none;text-shadow:none}' +
    '.nbtn.peligro:hover{background:var(--rojo)}' +
    '.notas-vacio{color:var(--fosforo-tenue)}';
  document.head.appendChild(css);

  // ---------- Pantalla de notas (reemplaza a la de la tortuga mientras está abierta) ----------
  var main = document.querySelector('main');
  var ventana = document.createElement('section');
  ventana.className = 'ventana notas-ventana';
  ventana.setAttribute('aria-label', 'Anotador');
  ventana.innerHTML =
    '<span class="titulo">═ NOTAS ═</span>' +
    '<div class="notas-cuerpo">' +
    '<div class="notas-lista" id="notas-lista" role="list"></div>' +
    '<textarea id="notas-texto" maxlength="2000" placeholder="Escribí lo que no quieras olvidar. Ctrl+Enter guarda." aria-label="Nueva nota"></textarea>' +
    '<div class="notas-acciones">' +
    '<button type="button" class="nbtn" id="notas-guardar">[ Guardar nota ]</button>' +
    '<button type="button" class="nbtn" id="notas-md">[ Descargar .md ]</button>' +
    '<button type="button" class="nbtn" id="notas-txt">[ Descargar .txt ]</button>' +
    '<button type="button" class="nbtn" id="notas-cerrar">[ Volver a la tortuga ]</button>' +
    '</div></div>';
  main.appendChild(ventana);
  var lista = ventana.querySelector('#notas-lista');
  var area = ventana.querySelector('#notas-texto');

  var teclas = document.querySelector('.barra .teclas');
  var bNotas = document.createElement('button');
  bNotas.type = 'button'; bNotas.className = 'tecla'; bNotas.id = 'b-notas';
  bNotas.innerHTML = '<b>F3</b>Notas';
  teclas.insertBefore(bNotas, teclas.querySelector('#b-parar'));

  function abierto() { return document.body.classList.contains('ver-notas'); }
  function abrir(foco) {
    document.body.classList.add('ver-notas');
    cargar().then(pintar);
    if (foco) setTimeout(function () { area.focus(); }, 0);
  }
  function cerrar() { document.body.classList.remove('ver-notas'); T().entrada.focus(); }
  function alternar() { if (abierto()) cerrar(); else abrir(true); }
  bNotas.addEventListener('click', alternar);
  ventana.querySelector('#notas-cerrar').addEventListener('click', cerrar);
  document.addEventListener('keydown', function (e) { if (e.key === 'F3') { e.preventDefault(); alternar(); } });

  // ---------- Servidor ----------
  function pedir(url, metodo, cuerpo) {
    return fetch(url, { method: metodo, credentials: 'same-origin', headers: cuerpo ? { 'content-type': 'application/json' } : undefined, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) { return r.json().catch(function () { return { ok: false, mensaje: 'Algo falló. Probá de nuevo.' }; }); })
      .catch(function () { return { ok: false, mensaje: 'Sin conexión. Probá de nuevo.' }; });
  }
  function cargar() {
    return pedir('/api/notas', 'GET').then(function (r) { if (r.notas) { notas = r.notas; cargadas = true; } });
  }
  function guardar(texto) {
    return pedir('/api/notas', 'POST', { texto: texto }).then(function (r) {
      if (r.ok) { notas.push(r.nota); pintar(); }
      return r;
    });
  }
  function borrar(n) {
    var nota = notas[n - 1];
    if (!nota) return Promise.resolve({ ok: false, mensaje: 'No tenés una nota número ' + n + '. Mirá la lista con notas.' });
    return pedir('/api/notas/' + nota.id, 'DELETE').then(function (r) { if (r.ok) { notas.splice(n - 1, 1); pintar(); } return r; });
  }
  function cambiar(n, texto) {
    var nota = notas[n - 1];
    return pedir('/api/notas/' + nota.id, 'PATCH', { texto: texto }).then(function (r) { if (r.ok) { nota.texto = texto; pintar(); } return r; });
  }
  function descargar(formato) { location.href = '/api/notas/exportar?formato=' + formato; }

  // ---------- Pantalla ----------
  function fecha(iso) { return new Date(iso).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function pintar() {
    lista.textContent = '';
    if (!notas.length) { var v = document.createElement('div'); v.className = 'notas-vacio'; v.textContent = 'Todavía no anotaste nada. Escribí abajo o usá el comando nota.'; lista.appendChild(v); return; }
    notas.forEach(function (n, i) {
      var d = document.createElement('div'); d.className = 'nota'; d.setAttribute('role', 'listitem');
      var meta = document.createElement('div'); meta.className = 'meta';
      meta.textContent = '#' + (i + 1) + ' · ' + fecha(n.creadaEn) + (n.nivel ? ' · ' + n.nivel : '') + '  ';
      var ed = document.createElement('button'); ed.type = 'button'; ed.className = 'nbtn'; ed.textContent = '[editar]';
      ed.addEventListener('click', function () { editando = i + 1; area.value = n.texto; area.focus(); guardarBtn.textContent = '[ Guardar cambios ]'; });
      var bo = document.createElement('button'); bo.type = 'button'; bo.className = 'nbtn peligro'; bo.textContent = '[borrar]';
      bo.addEventListener('click', function () { if (confirm('¿Borrar esta nota?')) borrar(i + 1); });
      meta.appendChild(ed); meta.appendChild(document.createTextNode(' ')); meta.appendChild(bo);
      var t = document.createElement('div'); t.className = 'txt'; t.textContent = n.texto;
      d.appendChild(meta); d.appendChild(t); lista.appendChild(d);
    });
    lista.scrollTop = lista.scrollHeight;
  }
  var guardarBtn = ventana.querySelector('#notas-guardar');
  function enviarArea() {
    var texto = area.value.trim();
    if (!texto) return;
    var n = editando; editando = null; guardarBtn.textContent = '[ Guardar nota ]';
    (n ? cambiar(n, texto) : guardar(texto)).then(function (r) {
      if (r.ok) { area.value = ''; } else { T().decir(r.mensaje || 'No pude guardar la nota.', 'error'); }
    });
  }
  guardarBtn.addEventListener('click', enviarArea);
  ventana.querySelector('#notas-md').addEventListener('click', function () { descargar('md'); });
  ventana.querySelector('#notas-txt').addEventListener('click', function () { descargar('txt'); });
  // Las teclas del anotador no deben llegar a la terminal ni al juego (flechas, F1, F2, Escape).
  area.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); enviarArea(); }
    if (e.key === 'Escape') { editando = null; guardarBtn.textContent = '[ Guardar nota ]'; area.value = ''; cerrar(); }
  });

  // ---------- Comandos ----------
  function listarEnTerminal() {
    var t = T();
    if (!notas.length) { t.decirHTML('Todavía no anotaste nada. Probá: ' + t.chip('nota hoy aprendí repetir'), 'tenue'); return; }
    notas.forEach(function (n, i) { t.decir('#' + (i + 1) + ' (' + fecha(n.creadaEn) + ') ' + n.texto, 'ok'); });
    t.decirHTML('Borrar una: ' + t.chip('borrar_nota 1') + '   Bajarlas: ' + t.chip('exportar_notas'), 'tenue');
  }
  var anterior = window.__comandoExtra;
  window.__comandoExtra = function (src) {
    var m = src.trim().match(/^(\S+)\s*([\s\S]*)$/);
    if (m) {
      var cmd = m[1].toLowerCase(), resto = m[2].trim(), t = T();
      var sinTilde = cmd.normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (sinTilde === 'nota' && /^(borrar|eliminar)\s/i.test(resto)) { cmd = 'borrar_nota'; resto = resto.replace(/^\S+\s*/, ''); }
      if (cmd === 'borrar' && /^nota\s/i.test(resto)) { cmd = 'borrar_nota'; resto = resto.replace(/^\S+\s*/, ''); }
      if (sinTilde === 'nota') {
        if (!resto) { abrir(true); t.decir('Anotador abierto. Cerralo con F3.', 'tenue'); return Promise.resolve(); }
        return guardar(resto).then(function (r) { t.decir(r.ok ? 'Nota guardada (#' + notas.length + ').' : (r.mensaje || 'No pude guardar la nota.'), r.ok ? 'ok' : 'error'); });
      }
      if (sinTilde === 'notas') return cargar().then(function () { pintar(); abrir(false); listarEnTerminal(); });
      if (cmd === 'borrar_nota') {
        var n = parseInt(resto, 10);
        if (!n) { t.decir('Decime qué número de nota borrar. Por ejemplo: borrar_nota 2', 'error'); return Promise.resolve(); }
        return (cargadas ? Promise.resolve() : cargar()).then(function () { return borrar(n); }).then(function (r) { t.decir(r.ok ? 'Nota ' + n + ' borrada.' : (r.mensaje || 'No pude borrarla.'), r.ok ? 'ok' : 'error'); });
      }
      if (cmd === 'exportar_notas') {
        descargar(/^txt\b/i.test(resto) ? 'txt' : 'md');
        t.decir('Te bajo tus notas. Si querés texto plano: exportar_notas txt', 'ok');
        return Promise.resolve();
      }
    }
    return anterior ? anterior(src) : null;
  };

  var arranque = window.__alArrancar;
  // El de PORTAL es async (puede reproducir la intro): la sugerencia sale cuando termina.
  window.__alArrancar = function () {
    return Promise.resolve(arranque && arranque()).then(function () {
      var t = T();
      t.decirHTML('Para anotar lo que aprendés: ' + t.chip('nota <lo que quieras recordar>') + ' o apretá F3.', 'tenue');
    });
  };
})();
`;
