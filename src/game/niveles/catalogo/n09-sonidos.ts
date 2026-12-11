import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n9-sonidos",
  etapa: "assets",
  titulo: "Sonidos y música",
  objetivo: "Ponele un sonido y una música a tu juego.",
  paraQue: "Describir algo que no se ve. Obliga a buscar palabras más precisas para pedir.",
  desbloquea: ["herramienta:sonido", "herramienta:musica"],
  paraPasar: [{ tipo: "contador", nombre: "sonidos_en_juego", minimo: 2 }],
  puntosAlPasar: 30,
  ai: { modo: "assets", herramientas: ["crearSprite", "crearSonido", "crearMusica", "repreguntar"] },
});
