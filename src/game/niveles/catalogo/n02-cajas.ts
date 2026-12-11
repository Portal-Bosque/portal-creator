import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n2-cajas",
  etapa: "comandos",
  titulo: "Cajas (variables)",
  objetivo: "Guardá números en cajas y cambialas mientras dibujás.",
  paraQue: "Variables como cajas con nombre. Son las mismas cajas (velocidad, largo) que después cambia la viborita.",
  desbloquea: ["cmd:variable", "cmd:escribir", "cmd:variables", "cmd:velocidad", "cmd:monitor", "premio:monitor-ambar"],
  desafios: ["espiral"],
  paraPasar: [
    { tipo: "medida", medida: "sets", minimo: 6, texto: "Creá o cambiá cajas 6 veces" },
    {
      tipo: "medida",
      medida: "setsBucle",
      minimo: 1,
      texto: "Cambiá una caja adentro de un repetir (por ejemplo lado = lado + 5)",
    },
  ],
  puntosAlPasar: 20,
});
