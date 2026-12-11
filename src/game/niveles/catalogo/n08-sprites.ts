import { RECETA_DIBUJOS } from "../../pedidometro.ts";
import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n8-sprites",
  etapa: "assets",
  titulo: "Dibujos con AI",
  objetivo: "Creá el dibujo de tu personaje y mejoralo cambiando el pedido al menos una vez.",
  paraQue: "Un pedido también se itera: el mismo ciclo que con las reglas, pero ahora con imágenes. Cambiar una sola cosa del pedido y comparar.",
  desbloquea: ["herramienta:sprite", "cmd:crear"],
  paraPasar: [{ tipo: "contador", nombre: "assets_iterados", minimo: 1 }],
  puntosAlPasar: 30,
  ai: { modo: "assets", herramientas: ["crearSprite", "repreguntar"], pedidometro: RECETA_DIBUJOS },
  intro: [
    { tipo: "portal", texto: "¡Aprendí a dibujar! Bueno, más o menos. Vos me tenés que decir bien qué querés." },
    { tipo: "terminal", texto: "Comando nuevo:  [[crear sprite <cómo es>]]", estilo: "pista" },
  ],
});
