import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n4-bucle",
  etapa: "comandos",
  titulo: "Para siempre",
  objetivo: "Enseñale palabras nuevas a la tortuga con aprender y usalas.",
  paraQue: "Bucles infinitos y funciones propias: la idea de que un juego es algo que corre todo el tiempo.",
  desbloquea: ["cmd:por_siempre", "cmd:aprender", "cmd:esperar", "premio:monitor-blanco"],
  paraPasar: [
    { tipo: "medida", medida: "defs", minimo: 2, texto: "Enseñale 2 palabras nuevas a la tortuga con aprender" },
    { tipo: "medida", medida: "llamadas", minimo: 5, texto: "Usá tus palabras nuevas 5 veces" },
  ],
  puntosAlPasar: 20,
});
