import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n0-tortuga",
  etapa: "comandos",
  titulo: "La tortuga",
  objetivo: "Mové la tortuga y dibujá con colores.",
  paraQue: "Perderle el miedo a la terminal: escribir, equivocarse y ver que no pasa nada. Los comandos se descubren con ayuda.",
  desbloquea: [
    "cmd:ayuda", "cmd:avanzar", "cmd:retroceder", "cmd:derecha", "cmd:izquierda",
    "cmd:color", "cmd:limpiar", "cmd:pista", "cmd:sonido",
  ],
  paraPasar: [
    { tipo: "medida", medida: "movs", minimo: 25, texto: "Hacé 25 movimientos o giros" },
    { tipo: "medida", medida: "colores", minimo: 3, texto: "Dibujá con 3 colores distintos" },
  ],
  puntosAlPasar: 20,
});
