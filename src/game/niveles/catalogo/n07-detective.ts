import { definirNivel } from "../tipos.ts";

export default definirNivel({
  id: "n7-detective",
  etapa: "ai",
  titulo: "Detective de errores",
  objetivo: "PORTAL también se equivoca. Encontrá el error en 3 propuestas.",
  paraQue: "Leer con ojo crítico lo que propone una AI. Refuerza la segunda verdad: PORTAL se equivoca aunque suene segura.",
  desbloquea: ["cmd:detective"],
  paraPasar: [{ tipo: "contador", nombre: "errores_encontrados", minimo: 3 }],
  puntosAlPasar: 30,
  ai: { modo: "detective", herramientas: ["proponerRegla"] },
  intro: [
    { tipo: "portal", texto: "Te lo prometí, {nombre}: escondí un error en una regla." },
    { tipo: "portal", texto: "Pedime algo con [[detective <lo que quieras>]] y te voy a dar 3 reglas. Una está mal. ¿Me agarrás?" },
  ],
});
