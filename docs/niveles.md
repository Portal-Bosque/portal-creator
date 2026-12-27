# Niveles, recorridos y cómo entra la AI

Esta es la guía para el equipo que diseña el juego. Se puede agregar, cambiar o reordenar niveles sin tocar la base de datos, las páginas ni la API.

## La idea en una línea

Todo el recorrido enseña a **iterar**: pensar qué pedir y cómo, predecir qué va a pasar, probar, y cambiar una sola cosa por vez. Primero con comandos escritos a mano, después con PORTAL (la AI), después con dibujos y sonidos.

## Engine y datos

El juego tiene dos partes que no se mezclan:

- **El engine** sabe *hacer* cosas: la terminal, la tortuga, VIBORITA, PORTAL, los sonidos. Corre comandos, mide lo que hace el chico (movimientos, colores, cuántas veces usó repetir o si…), corre los desafíos de figuras y los juegos. **No sabe nada de niveles.** Vive en `src/game/tortuga/` (`terminal.html`, `portal-ai.ts`) y en `src/ai/`, `src/assets/`.
- **Los datos** dicen *qué se juega*: los niveles, los desafíos de figuras y los recorridos. Son archivos chicos en `src/game/niveles/`, `src/game/desafios/` y `src/game/recorridos/`. Crear o cambiar un nivel o un desafío es tocar solo estos archivos.

El servidor arma con los datos lo que el engine necesita (`src/game/tortuga/datos.ts`): qué comandos y premios abre cada nivel, qué desafíos ofrece y qué hay que hacer para pasar. La terminal lo muestra en `pista`, festeja al toque cuando se cumple, y **el servidor es el que decide** que el chico subió (`src/game/progression.ts`, `revisarNivel`).

El HTML de la terminal también funciona suelto (sin la app). Para eso lleva una copia de los niveles de la etapa "comandos" que escribe `npm run tortuga`. No se edita a mano: un test avisa si quedó vieja.

## Las piezas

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
  desafios/
    catalogo/d01-cuadrado.ts    ★ Un archivo por desafío de figura: nombre, programa y con cuántos comandos da ★★★
    index.ts                      La lista (su orden es el número que ve el chico: desafio 1, desafio 2...)
  tortuga/comandos.ts             Los comandos y premios que existen en el engine (para el validador)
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
  desafios: ["cuadrado"],       // desafíos de figuras que se abren acá (opcional)
  paraPasar: [{ tipo: "contador", nombre: "predicciones", minimo: 3, texto: "Hacé 3 predicciones" }],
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

**Para pasar.** Todas las condiciones se tienen que cumplir. `texto` es lo que ve el chico en `pista` (si no lo ponés, se arma uno). Hay tres tipos:
- `{ tipo: "medida", medida: "reps", minimo: 8 }`: algo que la terminal mide sola. Las medidas que existen están en `MEDIDAS` (`src/game/niveles/tipos.ts`): `movs`, `colores`, `conteos`, `reps`, `sets`, `setsBucle`, `sis`, `sinos`, `borde`, `defs`, `llamadas`.
- `{ tipo: "contador", nombre: "reglas_viborita", minimo: 3 }`: algo que el engine avisa al servidor por nombre (`reglas_viborita`, `predicciones`, `assets_iterados`, `sonidos_en_juego`…). Si inventás un contador nuevo, el engine tiene que mandarlo.
- `{ tipo: "desafio", id: "cuadrado", estrellas: 3 }`: un desafío de figura con al menos esas estrellas.

Medir algo nuevo (por ejemplo "usó `levantar`") sí es tocar el engine: sumar la medida en `terminal.html` y en `MEDIDAS`.

## Desafíos de figuras

Un desafío es una figura punteada que el chico copia con la tortuga. Cuantos menos comandos, más estrellas.

```ts
export default definirDesafio({
  id: "cuadrado",                                  // las estrellas se guardan con este id
  nombre: "Cuadrado",
  programa: "repetir 4 [ avanzar 100 derecha 90 ]", // dibuja la figura (y es una solución)
  mejor: 3,                                         // ★★★ con 3 comandos o menos, ★★ con el doble
});
```

**Agregar un desafío.** Copiá un archivo de `src/game/desafios/catalogo/`, cambiá el id y el programa, sumalo a `src/game/desafios/index.ts` y abrilo en un nivel con `desafios: ["mi-id"]`. Si querés que un nivel se pase con ese desafío, agregá `{ tipo: "desafio", id: "mi-id", estrellas: 2 }` a su `paraPasar`. Después `npm run tortuga` (para la copia del HTML suelto), `npm run niveles` y `npm test`.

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
- un paso de una intro está vacío o una elección tiene menos de 2 opciones;
- un nivel abre un comando o un premio que el engine no tiene, usa una medida que no existe o nombra un desafío que no existe.

## Dónde se juega

Todo el recorrido se juega en la Terminal Tortuga (`src/game/tortuga/terminal.html`, que la app sirve en `/jugar/tortuga`). Cuando el chico tiene `modo:ai`, se le suma PORTAL ahí mismo con `src/game/tortuga/portal-ai.ts`, que lee la definición del nivel:
- reproduce la `intro` la primera vez (y guarda el contador `intro:<id>` para no repetirla);
- `preguntar` va a `/api/portal`, que devuelve la propuesta o la repregunta como tarjetas;
- el pedidómetro se prende mientras el chico escribe `preguntar ...`, `crear sprite ...` o `crear sonido ...` (receta `RECETA_SONIDOS`: QUÉ ES, CÓMO SUENA, CUÁNTO DURA). `crear sprite` solo frena pedidos de menos de 4 palabras a los que les faltan 2 o más partes: las pistas son una lista cerrada de palabras y no conocen todo lo que un chico puede pedir;
- `predigo 1` anota la predicción y suma el contador `predicciones`;
- `crear sprite ...` dibuja con el AI Gateway (`AI_IMAGE_MODEL`), y `cargar imagen viborita` o `manzana` lo pone en el juego;
- `crear sonido ...` y `crear musica ...` usan ElevenLabs por el AI Gateway (`AI_SONIDO_MODEL`, `AI_MUSICA_MODEL`). `cargar sonido comer|chocar|perder|ganar` engancha un sonido a un momento de VIBORITA (cada momento nuevo suma `sonidos_en_juego`), `cargar musica` la pone de fondo, `sonidos` lista todo y `escuchar sonido 2` repite uno. Desde el segundo intento PORTAL pregunta cuál suena mejor y suma `assets_iterados`.

Los docentes pueden saltar de nivel para probar con `ir_nivel 8` (o el id del nivel).

Falta: comparar sola la predicción con lo que pasó al jugar, y usar `detective` (nivel 7) desde la terminal.

Todos los niveles corren en la misma terminal: el servidor le pasa el recorrido entero (comandos, premios, desafíos y pasos de cada nivel, desde los datos) y la posición del chico. Al escribir reglas en la viborita, la terminal suma el contador `reglas_viborita`, que es lo que abre el nivel 6.
