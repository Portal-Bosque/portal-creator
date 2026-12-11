import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n4-bucle",
  etapa: "comandos",
  titulo: "Para siempre",
  objetivo: "Enseñale una palabra nueva a la tortuga con aprender.",
  paraQue: "Bucles infinitos y funciones propias: la idea de que un juego es algo que corre todo el tiempo.",
  desbloquea: ["cmd:por_siempre", "cmd:aprender", "cmd:esperar", "premio:monitor-blanco"],
  paraPasar: [{ tipo: "contador", nombre: "palabras_aprendidas", minimo: 1 }],
  puntosAlPasar: 20,
  nivelTortuga: 4,
});
