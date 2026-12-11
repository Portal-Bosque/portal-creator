import { definirRecorrido } from "./tipos.ts";

/**
 * Ejemplo de otra versión: una clase suelta para chicos que ya programaron.
 * Arranca en la viborita con los comandos anteriores ya abiertos, pide menos para pasar
 * y salta el detective y los sonidos.
 */
export default definirRecorrido({
  id: "ai-directo",
  titulo: "Clase suelta: directo a la AI",
  descripcion: "Para una sola clase o chicos que ya saben programar: viborita con 1 regla propia, PORTAL y dibujos.",
  llavesIniciales: [
    "cmd:ayuda", "cmd:pista", "cmd:limpiar", "cmd:avanzar", "cmd:retroceder", "cmd:derecha", "cmd:izquierda",
    "cmd:color", "cmd:repetir", "cmd:variable", "cmd:variables", "cmd:si", "cmd:sonido",
  ],
  niveles: [
    { id: "n5-viborita", ajustes: { objetivo: "Escribí 1 regla propia para la viborita.", paraPasar: [{ tipo: "contador", nombre: "reglas_viborita", minimo: 1 }] } },
    { id: "n6-preguntar", ajustes: { paraPasar: [{ tipo: "contador", nombre: "predicciones", minimo: 2 }] } },
    "n8-sprites",
    // Sin el nivel de sonidos, el juego propio solo usa reglas y dibujos.
    { id: "n10-mi-juego", ajustes: { ai: { modo: "libre", herramientas: ["proponerRegla", "repreguntar", "crearSprite"], prediccion: "libre" } } },
  ],
});
