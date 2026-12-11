import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n0-tortuga",
  etapa: "comandos",
  titulo: "La tortuga",
  objetivo: "Mové la tortuga y dibujá. Probá 25 comandos.",
  paraQue: "Perderle el miedo a la terminal: escribir, equivocarse y ver que no pasa nada. Los comandos se descubren con ayuda.",
  desbloquea: ["cmd:ayuda", "cmd:avanzar", "cmd:retroceder", "cmd:derecha", "cmd:izquierda", "cmd:color", "cmd:limpiar", "cmd:pista"],
  paraPasar: [{ tipo: "contador", nombre: "comandos", minimo: 25 }],
  puntosAlPasar: 20,
  nivelTortuga: 0,
});
