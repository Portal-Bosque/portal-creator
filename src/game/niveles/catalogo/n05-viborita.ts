import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n5-viborita",
  etapa: "comandos",
  titulo: "VIBORITA.EXE",
  objetivo: "Cambiá el juego: escribí 3 reglas propias para la viborita.",
  paraQue: "Primer juego de verdad. Cambiar reglas a mano y ver el efecto es iterar sin AI: es lo que después se hace con PORTAL.",
  desbloquea: [
    "cmd:juego", "cmd:reglas", "cmd:regla", "cmd:borrar_regla", "cmd:crecer", "cmd:perder_vida",
    "cmd:nueva_manzana", "cmd:fin_del_juego", "cmd:bip", "cmd:pausa", "cmd:salir", "premio:forma-estrella",
  ],
  paraPasar: [{ tipo: "contador", nombre: "reglas_viborita", minimo: 3, texto: "Escribí 3 reglas propias para la viborita" }],
  puntosAlPasar: 30,
});
