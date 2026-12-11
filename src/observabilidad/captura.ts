/**
 * Registro de actividad para el panel docente. Mira lo que aparece en la terminal (#salida):
 * cada línea que empieza con el prompt es algo que el chico envió con Enter, y las líneas que
 * siguen son la respuesta de la terminal. Junta eso en eventos y los manda por tandas
 * (cada 5 s o 20 eventos) a /api/eventos. No toca el código de la tortuga.
 */
export const CAPTURA = `(function () {
  var PROMPT = "C:\\\\TORTUGA>";
  var sesion = crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, function (c) {
    return (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16);
  });
  var cola = [], actual = null, cierre = null, visto = false, esperados = [];
  // Lo que el chico mandó de verdad: Enter en la entrada, F1 o el botón de ayuda.
  function esperar(texto) { esperados.push({ texto: texto.trim(), t: Date.now() }); if (esperados.length > 10) esperados.shift(); }
  document.addEventListener("keydown", function (e) {
    if (!e.isTrusted) return;
    if (e.key === "Enter" && e.target && e.target.id === "entrada") esperar(e.target.value);
    if (e.key === "F1") esperar("ayuda");
  }, true);
  document.addEventListener("click", function (e) {
    if (e.isTrusted && e.target && e.target.closest && e.target.closest("#b-ayuda")) esperar("ayuda");
  }, true);
  function delChico(entrada) {
    var ahora = Date.now();
    for (var i = 0; i < esperados.length; i++) {
      if (esperados[i].texto === entrada.trim() && ahora - esperados[i].t < 3000) { esperados.splice(i, 1); return true; }
    }
    return false;
  }
  function cerrar() { if (actual) { cola.push(actual); actual = null; } if (cola.length >= 20) mandar(); }
  // Un comando queda abierto hasta 3 s sin líneas nuevas; al cerrar la página se manda igual.
  function mandar(todo) {
    if (todo === true) { clearTimeout(cierre); if (actual) { cola.push(actual); actual = null; } }
    if (!cola.length) return;
    var lote = cola.splice(0, 50);
    fetch("/api/eventos", { method: "POST", keepalive: true, credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sesion: sesion, ahora: Date.now(), eventos: lote }) }).catch(function () {});
  }
  function linea(clase, texto) {
    texto = texto.slice(0, 500);
    if (clase.split(" ").indexOf("ok") >= 0 && texto.indexOf(PROMPT) === 0) {
      cerrar();
      // Solo cuenta lo que mandó el chico (la demo del principio escribe sola).
      visto = delChico(texto.slice(PROMPT.length));
      if (!visto) return;
      actual = { t: Date.now(), tipo: "comando", entrada: texto.slice(PROMPT.length).slice(0, 2000), lineas: [[clase, texto]] };
    } else if (visto) {
      if (!actual) actual = { t: Date.now(), tipo: "comando", entrada: null, lineas: [] };
      if (actual.lineas.length < 80) actual.lineas.push([clase.slice(0, 30), texto]);
    }
    clearTimeout(cierre); cierre = setTimeout(cerrar, 3000);
  }
  cola.push({ t: Date.now(), tipo: "sesion", entrada: null, lineas: [] });
  function iniciar() {
    var salida = document.getElementById("salida");
    if (!salida) return;
    new MutationObserver(function (cambios) {
      cambios.forEach(function (c) { c.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        var fila = n.querySelector(".ayuda-fila"), texto = n.textContent || "";
        if (fila) texto = Array.prototype.map.call(fila.children, function (c) { return c.textContent; }).join("  ");
        linea(n.className || "", texto);
      }); });
    }).observe(salida, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
  setInterval(mandar, 5000);
  addEventListener("pagehide", function () { mandar(true); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") mandar(true); });
})();`;
