import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n10-mi-juego",
  etapa: "creador",
  titulo: "Mi juego",
  objetivo: "Armá tu propio juego. Probá, pedí feedback y mejoralo.",
  paraQue: "Usar todo junto con más libertad, y sumar el feedback de otros al ciclo.",
  desbloquea: ["modo:libre"],
  paraPasar: [],
  puntosAlPasar: 0,
  ai: {
    modo: "libre",
    herramientas: ["proponerRegla", "repreguntar", "crearSprite", "crearSonido", "crearMusica"],
    prediccion: "libre",
  },
});
