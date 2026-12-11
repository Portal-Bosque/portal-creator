import { definirRecorrido } from "./tipos.ts";

/** El taller completo de 6 clases: primero comandos a mano, después la AI, los assets y el juego propio. */
export default definirRecorrido({
  id: "taller",
  titulo: "Taller completo (6 clases)",
  descripcion: "Clases 1 a 3: tortuga, repetir, cajas, si y VIBORITA sin AI. Clases 4 a 6: PORTAL, dibujos y sonidos, y el juego propio.",
  niveles: [
    "n0-tortuga",
    "n1-repetir",
    "n2-cajas",
    "n3-si",
    "n4-bucle",
    "n5-viborita",
    "n6-preguntar",
    "n7-detective",
    "n8-sprites",
    "n9-sonidos",
    "n10-mi-juego",
  ],
});
