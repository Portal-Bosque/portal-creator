import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n1-repetir",
  etapa: "comandos",
  titulo: "Repetir",
  objetivo: "Dibujá un cuadrado usando repetir.",
  paraQue: "Primer bucle. El desafío da más estrellas con menos comandos, así descubren que repetir ahorra trabajo.",
  desbloquea: ["cmd:repetir", "cmd:desafio", "premio:forma-nave"],
  paraPasar: [{ tipo: "desafio", id: "cuadrado", estrellas: 3 }],
  puntosAlPasar: 20,
  nivelTortuga: 1,
});
