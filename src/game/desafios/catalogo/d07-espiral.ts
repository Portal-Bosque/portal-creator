import { definirDesafio } from "../tipos.ts";

export default definirDesafio({
  id: "espiral",
  nombre: "Espiral cuadrada",
  programa: "lado = 10 repetir 16 [ avanzar lado derecha 90 lado = lado + 10 ]",
  mejor: 6,
  paraQue: "Una caja que cambia adentro del repetir.",
});
