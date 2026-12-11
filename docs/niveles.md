# Niveles, recorridos y cómo entra la AI

Esta es la guía para el equipo que diseña el juego. Se puede agregar, cambiar o reordenar niveles sin tocar la base de datos, las páginas ni la API.

## La idea en una línea

Todo el recorrido enseña a **iterar**: pensar qué pedir y cómo, predecir qué va a pasar, probar, y cambiar una sola cosa por vez. Primero con comandos escritos a mano, después con PORTAL (la AI), después con dibujos y sonidos.

## Las tres piezas

```
src/game/
  niveles/
    catalogo/n06-preguntar.ts   ★ Un archivo por nivel: qué enseña, qué abre, cómo se pasa, su intro y su AI
    index.ts                      La lista de todos los niveles que existen (el catálogo)
    tipos.ts                      Qué campos tiene un nivel (con comentarios)
    validar.ts                    Chequeos automáticos
  recorridos/
    taller.ts                   ★ Una versión del juego: qué niveles y en qué orden
    ai-directo.ts               ★ Otra versión (ejemplo): clase suelta que arranca en la viborita
    index.ts                      La lista de recorridos y cuál está activo
  guion/                          Escenas fijas (las intros) y el motor que las recorre
  pedidometro.ts              ★ Las partes de un buen pedido (QUÉ, CUÁNDO, CUÁNTO...)
  levels.ts                       Le da el recorrido activo al resto de la app (no hace falta tocarlo)
src/ai/prompts/modos.ts       ★ Cómo se comporta PORTAL en cada modo
```

- **Nivel**: una unidad del juego. Vive en el catálogo aunque ningún recorrido lo use todavía.
- **Recorrido**: una versión del juego. Elige niveles del catálogo, los ordena y puede ajustarlos (por ejemplo, pedir 1 regla en vez de 3) sin tocar el archivo del nivel.
- **Modo de PORTAL**: cómo se comporta la AI. Varios niveles pueden compartir un modo.

## Qué tiene un nivel

```ts
export default definirNivel({
  id: "n6-preguntar",           // se guarda en la base: no cambiarlo una vez que hay chicos jugando
  etapa: "ai",                  // comandos | ai | assets | creador
  titulo: "Preguntale a PORTAL",
  objetivo: "Pedile una regla a PORTAL...",  // lo que ve el chico con `pista`
  paraQue: "Aprender a iterar con AI...",    // para el equipo: qué se aprende y por qué está armado así
  desbloquea: ["modo:ai", "cmd:preguntar"],  // llaves que se abren al llegar
  paraPasar: [{ tipo: "contador", nombre: "predicciones", minimo: 3 }],
  puntosAlPasar: 30,
  intro: [ ...pasos... ],       // escena fija la primera vez que llega (opcional)
  ai: { ... },                  // si el nivel usa PORTAL (opcional)
});
```

**Llaves.** El chico tiene la suma de las llaves de los niveles que pasó. Así los comandos aparecen de a poco.
- `cmd:repetir`: un comando de la terminal.
- `modo:ai`: prende PORTAL. `modo:libre`: chat abierto.
- `herramienta:sprite`, `herramienta:sonido`, `herramienta:musica`: lo que la AI puede generar.
- `premio:monitor-ambar`: cosméticos.

**Para pasar.** Todas las condiciones se tienen que cumplir. Hay dos tipos: un contador (`predicciones` llega a 3) o un desafío con estrellas. La terminal suma los contadores con eventos `{ tipo: "contador", nombre }`; si inventás un contador nuevo, la terminal tiene que mandarlo.

## Cómo se introduce la AI

La AI no está desde el principio. Aparece en el nivel que desbloquea `modo:ai` (hoy `n6-preguntar`), y llega en dos partes:

**1. La intro (guion fijo, sin AI).** Está en `intro` del nivel y siempre sale igual. En `n6-preguntar` es:
1. La señal: la terminal falla justo después de ganar la viborita y el chico escribe `abrir portal`.
2. PORTAL despierta: primera vez que la terminal acepta texto libre. Pregunta el nombre.
3. Las tres verdades: no es una persona, a veces se equivoca, propone y el chico decide.
4. Las chispas: energía diaria. Cada pregunta gasta una, así que pedir bien es ahorrar.

Los pasos posibles están en `src/game/guion/tipos.ts`: `portal` (habla PORTAL), `terminal` (escribe la terminal), `esperar` (el chico escribe), `elegir` (opciones), `tarjeta` (recuadro), `efecto` (glitch, portal, chispas) y `contar` (suma a un contador). `{nombre}` se reemplaza por el nombre del chico.

**2. El nivel con AI.** El campo `ai` dice cómo se comporta PORTAL ahí:

```ts
ai: {
  modo: "preguntar",                        // instrucciones en src/ai/prompts/modos.ts
  instrucciones: "Es la primera vez...",    // extra solo para este nivel
  herramientas: ["proponerRegla", "repreguntar"],
  prediccion: "opciones",                   // el chico elige entre 3, o "libre" para que la escriba
  pedidometro: RECETA_REGLAS,               // QUÉ, CUÁNDO, CUÁNTO
}
```

El ciclo dentro del nivel es: el chico pide con `preguntar`. Si el pedido es vago, PORTAL usa `repreguntar` con una sola pregunta, y la primera vez muestra las interpretaciones posibles. Si el pedido está claro, PORTAL usa `proponerRegla` con la regla, la explicación y las opciones de predicción. La regla no se agrega sola: el chico predice, la escribe él, juega y compara. El juego (no la AI) compara la predicción con lo que pasó.

**El pedidómetro** (`src/game/pedidometro.ts`) lista las partes de un buen pedido. La terminal lo usa para prender el medidor mientras el chico escribe, antes de gastar una chispa. El servidor lo usa para decirle a PORTAL qué parte falta. Hay dos recetas: `RECETA_REGLAS` (QUÉ, CUÁNDO, CUÁNTO) y `RECETA_DIBUJOS` (QUÉ ES, CÓMO ES, ESTILO). Se pueden sumar más.

**El prompt** que recibe el modelo se arma en capas (`src/ai/prompts/index.ts`): la base (tono y seguridad, igual para todos), el modo y las instrucciones del nivel, cómo se predice y qué le falta al pedido, y el contexto del chico (nombre, comandos que conoce, su juego).

Prototipo navegable de toda la introducción, con notas de diseño por escena: [`docs/prototipos/intro-portal.html`](prototipos/intro-portal.html) (abrir en el navegador).

## Recetas

**Cambiar un texto, un objetivo o cuánto hace falta para pasar.** Editá el archivo del nivel en `catalogo/`. Si el cambio es solo para una versión, ajustalo en el recorrido:

```ts
{ id: "n5-viborita", ajustes: { paraPasar: [{ tipo: "contador", nombre: "reglas_viborita", minimo: 1 }] } }
```

**Agregar un nivel.**
1. Copiá un nivel parecido en `src/game/niveles/catalogo/` con un id nuevo.
2. Sumalo a la lista en `src/game/niveles/index.ts`.
3. Ponelo en el recorrido que corresponda, en `src/game/recorridos/`.
4. Corré `npm run niveles` y `npm test`.

**Armar otra versión del juego.** Creá un archivo en `src/game/recorridos/` (copiá `ai-directo.ts`), sumalo a `RECORRIDOS` en `recorridos/index.ts` y elegilo con la variable de entorno `NEXT_PUBLIC_RECORRIDO` en Vercel. Si no arranca en la tortuga, poné en `llavesIniciales` los comandos que el chico ya debería tener.

**Cambiar cómo habla PORTAL.** Para todos los niveles: `src/ai/prompts/base.ts`. Para un modo: `src/ai/prompts/modos.ts`. Para un solo nivel: `ai.instrucciones` en el archivo del nivel.

**Cambiar la intro de la AI.** Editá `intro` en `catalogo/n06-preguntar.ts`. Si movés la AI a otro nivel, mové también `modo:ai` y la intro: el validador avisa si un nivel usa AI antes de que se desbloquee.

## Chequeos

`npm run niveles` muestra cada recorrido con sus niveles y revisa que no haya errores. `npm test` corre los mismos chequeos y prueba el motor de guiones y el pedidómetro. El validador avisa, por ejemplo, si:
- dos niveles tienen el mismo id, o un recorrido nombra un nivel que no existe;
- un nivel usa AI, o una herramienta como `crearSprite`, antes de que se desbloquee;
- el último nivel tiene condiciones para pasar, o uno del medio no tiene;
- un paso de una intro está vacío o una elección tiene menos de 2 opciones.

## Dónde se juega

Todo el recorrido se juega en la Terminal Tortuga (`src/game/tortuga/terminal.html`, que la app sirve en `/jugar/tortuga`). Cuando el chico tiene `modo:ai`, se le suma PORTAL ahí mismo con `src/game/tortuga/portal-ai.ts`, que lee la definición del nivel:
- reproduce la `intro` la primera vez (y guarda el contador `intro:<id>` para no repetirla);
- `preguntar` va a `/api/portal`, que devuelve la propuesta o la repregunta como tarjetas;
- el pedidómetro se prende mientras el chico escribe `preguntar ...`, `crear sprite ...` o `crear sonido ...` (receta `RECETA_SONIDOS`: QUÉ ES, CÓMO SUENA, CUÁNTO DURA);
- `predigo 1` anota la predicción y suma el contador `predicciones`;
- `crear sprite ...` dibuja con el AI Gateway (`AI_IMAGE_MODEL`), y `cargar imagen viborita` o `manzana` lo pone en el juego;
- `crear sonido ...` y `crear musica ...` usan ElevenLabs por el AI Gateway (`AI_SONIDO_MODEL`, `AI_MUSICA_MODEL`). `cargar sonido comer|chocar|perder|ganar` engancha un sonido a un momento de VIBORITA (cada momento nuevo suma `sonidos_en_juego`), `cargar musica` la pone de fondo, `sonidos` lista todo y `escuchar sonido 2` repite uno. Desde el segundo intento PORTAL pregunta cuál suena mejor y suma `assets_iterados`.

Los docentes pueden saltar de nivel para probar con `ir_nivel 8` (o el id del nivel).

Falta: comparar sola la predicción con lo que pasó al jugar, y usar `detective` (nivel 7) desde la terminal.

Los niveles 0 a 5 corren con los desafíos propios de la tortuga. Cada uno dice con `nivelTortuga` a qué nivel de la tortuga corresponde. Al escribir reglas en la viborita, la terminal suma el contador `reglas_viborita`, que es lo que abre el nivel 6.
