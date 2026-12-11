import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n2-cajas",
  etapa: "comandos",
  titulo: "Cajas (variables)",
  objetivo: "Guardá un número en una caja y usala para dibujar la espiral.",
  paraQue: "Variables como cajas con nombre. Son las mismas cajas (velocidad, largo) que después cambia la viborita.",
  desbloquea: ["cmd:caja", "premio:monitor-ambar"],
  paraPasar: [{ tipo: "desafio", id: "espiral", estrellas: 1 }],
  puntosAlPasar: 20,
  nivelTortuga: 2,
});
