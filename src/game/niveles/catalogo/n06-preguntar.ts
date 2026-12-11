import { RECETA_REGLAS } from "../../pedidometro.ts";
import { definirNivel } from "../tipos.ts";

/**
 * El nivel donde aparece PORTAL. La intro es guion fijo (sin AI): la señal, PORTAL se presenta,
 * las tres verdades y las chispas. Después, cada `preguntar` va a la AI con el modo "preguntar".
 * Prototipo navegable de esta intro: docs/prototipos/intro-portal.html
 */
export default definirNivel({
  id: "n6-preguntar",
  etapa: "ai",
  titulo: "Preguntale a PORTAL",
  objetivo: "Pedile una regla a PORTAL. Antes de usarla, decí qué creés que va a pasar. Hacelo 3 veces.",
  paraQue:
    "Aprender a iterar con AI: pensar qué pedir y cómo (QUÉ, CUÁNDO, CUÁNTO), predecir antes de probar, y cambiar una sola cosa por vez. La AI propone y el chico decide y escribe.",
  desbloquea: ["modo:ai", "cmd:preguntar", "cmd:chispas"],
  paraPasar: [{ tipo: "contador", nombre: "predicciones", minimo: 3 }],
  puntosAlPasar: 30,
  ai: {
    modo: "preguntar",
    herramientas: ["proponerRegla", "repreguntar"],
    prediccion: "opciones",
    pedidometro: RECETA_REGLAS,
    instrucciones:
      "Es la primera vez que el chico usa una AI. Si el primer pedido es vago (por ejemplo \"hacelo mejor\"), " +
      "no propongas una regla: usá repreguntar con 3 interpretaciones distintas para que vea que tuviste que adivinar.",
  },
  intro: [
    // 1. La señal: la terminal falla justo después de ganar la viborita.
    { tipo: "efecto", efecto: "glitch" },
    { tipo: "terminal", texto: "▒▒ ERROR 0xP0RT4L: señal desconocida en C:\\PORTAL ▒▒", estilo: "alerta" },
    { tipo: "terminal", texto: "Algo se despertó cuando terminaste la viborita.", estilo: "tenue" },
    { tipo: "terminal", texto: "Para ver qué es, escribí:  [[abrir portal]]", estilo: "pista" },
    { tipo: "esperar", sugerencia: "abrir portal" },
    { tipo: "efecto", efecto: "portal" },

    // 2. PORTAL despierta. Primera vez que la terminal acepta texto libre.
    { tipo: "portal", texto: "...¿hola? ¡Funciona! Hola. Me llamo PORTAL." },
    { tipo: "portal", texto: "Estuve todo este tiempo adentro de la terminal, mirando cómo programabas la tortuga y la viborita." },
    { tipo: "portal", texto: "¿Cómo te llamás?" },
    { tipo: "terminal", texto: "Conmigo podés escribir normal, como en un chat.", estilo: "pista" },
    { tipo: "esperar", sugerencia: "{nombre}", prompt: "portal", libre: true, guardarEn: "apodo" },
    { tipo: "portal", texto: "¡Hola, {apodo}! ¿Viste? Me escribiste sin comando y te entendí. Eso es lo nuevo: yo entiendo palabras normales." },
    { tipo: "portal", texto: "Pero tu juego sigue entendiendo solo comandos. Y los comandos los escribís vos." },

    // 3. Lo que PORTAL es (y no es). Texto fijo para que sea siempre igual.
    {
      tipo: "tarjeta",
      titulo: "TRES VERDADES",
      lineas: [
        "1. NO SOY UNA PERSONA. Soy un programa que aprendió a escribir leyendo muchísimos textos.",
        "2. A VECES ME EQUIVOCO, aunque suene muy segura.",
        "3. YO PROPONGO, VOS DECIDÍS. Nunca toco tu juego: si querés usar una idea mía, la escribís vos.",
      ],
    },
    { tipo: "portal", texto: "¿Querés preguntarme algo sobre esto?" },
    {
      tipo: "elegir",
      opciones: [
        { texto: "Ok, entendido", respuesta: "¡Bien! Igual te lo voy a recordar cada tanto." },
        {
          texto: "¿Cómo sé si te equivocás?",
          respuesta: "Probando. Por eso, antes de usar una idea mía, vas a decir qué creés que va a pasar. Si pasa otra cosa, ¡me agarraste!",
        },
        {
          texto: "¿Sos una persona de verdad?",
          respuesta: "No. No tengo cuerpo, ni me acuerdo de ayer, ni siento cosas. Hablo como persona porque aprendí de textos que escribieron personas.",
        },
      ],
    },
    { tipo: "portal", texto: "Una cosa más: mi energía es limitada." },
    { tipo: "efecto", efecto: "chispas" },
    { tipo: "portal", texto: "Tenés CHISPAS para cada día. Cada pregunta gasta una. Pedir bien es ahorrar chispas." },
    { tipo: "terminal", texto: "Comando nuevo:  [[preguntar <lo que quieras>]]", estilo: "pista" },
    { tipo: "portal", texto: "Probemos. Pedime algo para tu viborita." },
    { tipo: "contar", contador: "intro_portal" },
  ],
});
