import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n1-repetir",
  etapa: "comandos",
  titulo: "Repetir",
  objetivo: "Usá repetir para dibujar figuras sin escribir todo de nuevo.",
  paraQue: "Primer bucle. Los desafíos dan más estrellas con menos comandos, así descubren que repetir ahorra trabajo.",
  desbloquea: ["cmd:repetir", "cmd:levantar", "cmd:bajar", "cmd:grosor", "cmd:centro", "cmd:desafio", "cmd:forma", "premio:forma-nave"],
  desafios: ["cuadrado", "triangulo", "escalera", "hexagono", "estrella", "molinete"],
  paraPasar: [
    {
      tipo: "medida",
      medida: "conteos",
      minimo: 3,
      texto: "Usá repetir para dibujar figuras con 3 cantidades de vueltas distintas (por ejemplo 3, 4 y 6)",
    },
    { tipo: "medida", medida: "reps", minimo: 8, texto: "Usá repetir 8 veces" },
  ],
  puntosAlPasar: 20,
});
