/**
 * Un guion es una escena fija de la terminal: lo que pasa la primera vez que el chico llega
 * a un nivel (por ejemplo, cuando aparece PORTAL). Es solo texto y pasos, sin AI, así
 * siempre sale igual y se puede escribir y revisar en equipo.
 *
 * En los textos, {nombre} se reemplaza por el nombre del chico, y {cualquierCosa} por lo
 * que se haya guardado con `guardarEn` en un paso anterior.
 */
export type Guion = Paso[];

export type EstiloLinea = "normal" | "pista" | "alerta" | "logro" | "tenue";

export type Paso =
  /** PORTAL habla (ámbar, letra por letra). */
  | { tipo: "portal"; texto: string }
  /** La terminal escribe algo. En `pista`, lo que va entre [[ ]] se resalta como comando. */
  | { tipo: "terminal"; texto: string; estilo?: EstiloLinea }
  /**
   * La terminal espera que el chico escriba. `sugerencia` se muestra en gris y se usa si aprieta Enter
   * sin escribir. Con `libre`, se acepta cualquier texto; si no, tiene que escribir `sugerencia`.
   */
  | { tipo: "esperar"; sugerencia: string; prompt?: "terminal" | "portal"; libre?: boolean; guardarEn?: string }
  /** El chico elige una opción; PORTAL contesta lo de esa opción. */
  | { tipo: "elegir"; opciones: { texto: string; respuesta: string }[]; guardarEn?: string }
  /** Un recuadro ámbar con título, como las tres verdades o una regla propuesta. */
  | { tipo: "tarjeta"; titulo: string; lineas: string[] }
  /** Un efecto visual o de sonido que implementa la terminal. */
  | { tipo: "efecto"; efecto: Efecto }
  /** Suma a un contador del progreso (por ejemplo, para contar que vio la intro). */
  | { tipo: "contar"; contador: string };

export type Efecto =
  | "glitch" // la pantalla tiembla y aparecen caracteres raros
  | "portal" // se abre el anillo de PORTAL
  | "chispas" // se llena la barra de chispas
  | "pitido";
