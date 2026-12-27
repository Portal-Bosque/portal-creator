/**
 * El pedidómetro: mira un pedido del chico y dice qué partes tiene y cuáles le faltan.
 * Corre en el navegador mientras escribe (para prender el medidor) y en el servidor
 * (para decirle a PORTAL qué repreguntar). Es una ayuda rápida por palabras clave: la AI
 * sigue siendo la que decide si entendió.
 *
 * Las partes se configuran por nivel (`ai.pedidometro` en el nivel). Hay recetas listas abajo.
 */
export type ParteDelPedido = {
  id: string;
  /** Lo que se ve en el medidor: "QUÉ", "CUÁNDO". */
  etiqueta: string;
  /** Palabras o pedazos que, si aparecen, prenden esta parte. Sin tildes ni mayúsculas. */
  pistas: string[];
  /** Lo que PORTAL pregunta si falta. */
  pregunta: string;
};

export type Medicion = { partes: { id: string; etiqueta: string; prendida: boolean }[]; faltan: ParteDelPedido[] };

const normalizar = (t: string) =>
  ` ${t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^\s*preguntar\s+/, "")
    .replace(/[^a-z0-9ñ ]+/g, " ")} `;

export function medirPedido(pedido: string, partes: ParteDelPedido[]): Medicion {
  const t = normalizar(pedido);
  const prendida = (p: ParteDelPedido) =>
    p.pistas.some((x) => (/^\d$/.test(x) ? /\d/.test(t) : t.includes(x.length <= 3 ? ` ${x} ` : x)));
  const r = partes.map((p) => ({ id: p.id, etiqueta: p.etiqueta, prendida: prendida(p) }));
  return { partes: r, faltan: partes.filter((p, i) => !r[i].prendida) };
}

/** Receta para pedir cambios a las reglas del juego: QUÉ cambia, CUÁNDO pasa y CUÁNTO. */
export const RECETA_REGLAS: ParteDelPedido[] = [
  {
    id: "que",
    etiqueta: "QUÉ",
    pistas: ["velocidad", "rapid", "lent", "despacio", "manzana", "vida", "largo", "larga", "color", "pared", "obstacul", "puntaje", "punto"],
    pregunta: "¿Qué querés que cambie? ¿La velocidad, el largo, las manzanas?",
  },
  {
    id: "cuando",
    etiqueta: "CUÁNDO",
    pistas: ["cuando", "cada vez", "cada", "si", "al comer", "al tocar", "siempre", "despues", "al principio"],
    pregunta: "¿Cuándo querés que pase? ¿Todo el tiempo o cuando pasa algo?",
  },
  {
    id: "cuanto",
    etiqueta: "CUÁNTO",
    pistas: ["0", "poquito", "un poco", "mucho", "doble", "triple", "dos", "tres", "bastante", "apenas", "mitad"],
    pregunta: "¿Cuánto? ¿Un poquito o mucho?",
  },
];

/** Receta para pedir dibujos: QUÉ es, CÓMO es (color, forma) y ESTILO. */
export const RECETA_DIBUJOS: ParteDelPedido[] = [
  {
    id: "que",
    etiqueta: "QUÉ ES",
    pistas: ["vibor", "manzana", "personaje", "fondo", "pared", "nave", "tortuga", "monstruo", "gato", "perro", "robot", "dragon", "cowboy", "vaquero", "caballo", "caballero", "princesa", "pirata", "ninja", "mago", "bruja", "fantasma", "dinosaurio", "pajaro", "pez", "auto", "cohete", "arbol", "casa", "heroe", "persona", "chico", "chica", "animal", "mascota", "payaso", "zombi", "alien", "sirena", "unicornio"],
    pregunta: "¿Qué es lo que querés dibujar?",
  },
  {
    id: "como",
    etiqueta: "CÓMO ES",
    pistas: ["verde", "rojo", "roja", "azul", "amarill", "negro", "blanco", "violeta", "grande", "chico", "chica", "con ", "ojos", "sombrero", "anteojos", "marron", "naranja", "rosa", "gris", "dorad", "plateado", "colores", "triangular", "redond", "cuadrad", "alas", "capa", "espada", "cola", "pelo", "peludo", "enorme", "gigante", "chiquito", "arriba", "sobre", "montado", "volando"],
    pregunta: "¿Cómo es? Decime un color o algo que tenga.",
  },
  {
    id: "estilo",
    etiqueta: "ESTILO",
    pistas: ["pixel", "dibujito", "retro", "realista", "tierno", "feo", "gracioso", "8 bits", "simple", "anime", "manga", "caricatura", "cartoon", "comic", "3d", "acuarela", "oscuro", "brillante", "neon", "kawaii", "futurista", "medieval", "estilo"],
    pregunta: "¿En qué estilo? ¿Pixel art, dibujito, retro?",
  },
];

/** Receta para pedir sonidos: QUÉ ES, CÓMO SUENA y CUÁNTO DURA. Describir algo que no se ve. */
export const RECETA_SONIDOS: ParteDelPedido[] = [
  {
    id: "que",
    etiqueta: "QUÉ ES",
    pistas: ["mordisc", "explosion", "campana", "salto", "golpe", "choque", "moneda", "risa", "grito", "aplauso", "laser", "pitido", "burbuja", "trompeta", "tambor", "silbido", "crujido", "muerde", "come", "musica", "melodia", "cancion", "ruido", "boing", "pop"],
    pregunta: "¿Qué es lo que suena? ¿Un mordisco, una campana, una explosión?",
  },
  {
    id: "como",
    etiqueta: "CÓMO SUENA",
    pistas: ["agudo", "grave", "fuerte", "suave", "metalic", "eco", "alegre", "triste", "gracioso", "miedo", "robot", "retro", "8 bits", "electronic", "tranquil", "rapid", "lent", "epic", "misterios"],
    pregunta: "¿Cómo suena? ¿Agudo o grave, fuerte o suave, alegre o de miedo?",
  },
  {
    id: "dura",
    etiqueta: "CUÁNTO DURA",
    pistas: ["corto", "corta", "largo", "larga", "rapido", "rapida", "segundo", "instante", "un toque", "breve", "loop", "repite"],
    pregunta: "¿Cuánto dura? ¿Cortito como un toque o más largo?",
  },
];
