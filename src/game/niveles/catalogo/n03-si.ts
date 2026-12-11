import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n3-si",
  etapa: "comandos",
  titulo: "Si",
  objetivo: "Hacé que la tortuga decida sola con si.",
  paraQue: "Condiciones. El si es la base de las reglas de la viborita y de todo lo que después propone PORTAL.",
  desbloquea: ["cmd:si", "cmd:tocando_borde", "cmd:azar", "premio:forma-tortuga"],
  paraPasar: [
    { tipo: "medida", medida: "sis", minimo: 6, texto: "Usá si 6 veces" },
    { tipo: "medida", medida: "sinos", minimo: 1, texto: "Usá un si con sino" },
    { tipo: "medida", medida: "borde", minimo: 1, texto: "Hacé que la tortuga se dé cuenta de que toca el borde" },
  ],
  puntosAlPasar: 20,
});
