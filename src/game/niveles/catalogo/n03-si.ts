import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n3-si",
  etapa: "comandos",
  titulo: "Si",
  objetivo: "Hacé que la tortuga decida sola con si.",
  paraQue: "Condiciones. El si es la base de las reglas de la viborita y de todo lo que después propone PORTAL.",
  desbloquea: ["cmd:si", "cmd:azar", "premio:forma-tortuga"],
  paraPasar: [{ tipo: "contador", nombre: "reglas_si", minimo: 3 }],
  puntosAlPasar: 20,
  nivelTortuga: 3,
});
