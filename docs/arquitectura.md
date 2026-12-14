# Arquitectura de Portal Creador

## Qué es

Una app tipo Claude o ChatGPT, pero para chicos de 8 años en adelante y armada como un juego. El chico entra con usuario y PIN, y ve una terminal. Al principio la terminal entiende solo comandos fijos (la Terminal Tortuga y VIBORITA). Al avanzar de nivel se desbloquea un asistente con AI que propone cambios, y más adelante herramientas que generan sprites, sonidos y música. Lo que se enseña en todo el recorrido es a **iterar**: probar, mirar qué pasó, cambiar una cosa y volver a probar, primero con código y después con pedidos (prompts).

El progreso de cada chico se guarda en la base de datos.

## Stack (Vercel)

| Pieza | Qué usamos | Por qué |
|---|---|---|
| App | **Next.js 16** (App Router, TypeScript, Tailwind) | Es el framework de Vercel. Páginas, API y server actions en un solo proyecto. |
| Base de datos | **Neon Postgres** desde el Marketplace de Vercel + **Drizzle ORM** | La integración crea `DATABASE_URL` sola. Drizzle da tipos y migraciones en SQL legible. |
| AI | **AI SDK 7** + **Vercel AI Gateway** | Una sola key (o OIDC en Vercel) para Claude y cualquier otro modelo. Se cambia de modelo con la variable `AI_MODEL`. |
| Archivos generados | **Vercel Blob** | Donde quedan los PNG y MP3 que generan los chicos. |
| Sesión | Cookie `httpOnly` firmada con **jose** (JWT HS256) | Simple, sin servicio externo. Ver "Login" abajo. |
| Assets | Sprites: modelo de imágenes del **AI Gateway** (`AI_IMAGE_MODEL`, por defecto `openai/gpt-image-2`). Sonidos y música: ElevenLabs a través del **AI Gateway** (`elevenlabs/sound-effects-v2`, `elevenlabs/music-v2.5`). SpriteCook queda como alternativa futura para sprites. | Detrás de una interfaz común, cada uno se prende con su API key. |

## Mapa del código

El mapa completo, con "dónde toco para cada cosa", está en el [README](../README.md#estructura). Acá va lo que importa para entender la arquitectura:

```
src/
  proxy.ts                 Chequeo rápido: sin cookie → /entrar
  app/
    entrar/                Login usuario + PIN (server action)
    jugar/                 Página del chico: un iframe con la Terminal Tortuga
    jugar/tortuga/         Sirve el HTML de la tortuga con el progreso, PORTAL y la captura ya inyectados
    docente/               Panel del docente (crear chicos, clase en vivo, terminal de cada chico)
    api/tortuga/           La tortuga guarda su estado (nivel, comandos, puntos)
    api/progreso/          Eventos del juego: el servidor decide si sube de nivel
    api/portal/            PORTAL: una respuesta por pedido (propone reglas o repregunta)
    api/assets/            `crear sprite ...` desde la terminal
    api/nivel/             Solo docentes: `ir_nivel N` para probar
    api/notas/             Anotador: notas del chico (guardar, editar, borrar) y exportar a .md/.txt
    api/eventos/           Observabilidad: lo que el chico escribe y lo que la terminal responde
    api/cron/limpiar/      Borra eventos de más de 90 días (Vercel Cron)
  db/
    schema.ts              Tablas (ver abajo)
    index.ts               Conexión a Neon
  lib/auth/
    pin.ts                 Hash del PIN (scrypt) y reglas de bloqueo
    session.ts             Cookie firmada
    dal.ts                 usuarioActual(), requerirUsuario(), requerirDocente()
  game/
    niveles/catalogo/      ★ Un archivo por nivel: qué enseña, qué desbloquea, cómo se pasa, su intro y su AI
    recorridos/            ★ Versiones del juego: qué niveles y en qué orden (ver docs/niveles.md)
    desafios/catalogo/     ★ Un archivo por desafío de figura (cuadrado, estrella...)
    guion/                 Intros fijas (como la aparición de PORTAL) y el motor que las recorre
    pedidometro.ts         ★ Partes de un buen pedido (QUÉ, CUÁNDO, CUÁNTO)
    levels.ts              El recorrido activo para el resto de la app
    progression.ts         Aplica eventos y revisarNivel(): el único que decide subir de nivel
    eventos.ts             Tipos de eventos que manda la terminal
    tortuga/terminal.html  ★ El engine: terminal, tortuga y VIBORITA, sin niveles adentro. Después de editarla: npm run tortuga
    tortuga/datos.ts       Arma, desde los niveles y desafíos, lo que el engine necesita saber
    tortuga/comandos.ts    Comandos y premios que existen en el engine (los usa el validador)
    tortuga/html.ts        Generado desde terminal.html. No se edita a mano
    tortuga/portal-ai.ts   ★ PORTAL dentro de la tortuga: preguntar, predigo, crear sprite...
    tortuga/sync.ts        Guarda el estado de la tortuga y revisa si sube de nivel
  ai/
    prompts/base.ts        ★ System prompt base: tono, pedagogía y seguridad para chicos
    prompts/modos.ts       ★ Instrucciones por modo (preguntar, detective, assets, libre)
    prompts/index.ts       Arma el prompt final por capas
    herramientas.ts        Tools de la AI, filtradas por lo que el chico desbloqueó
    limites.ts             Cupo diario por chico (mensajes y assets) y tokens usados
    modelo.ts              Qué modelo usar (AI_MODEL)
  assets/
    tipos.ts               Interfaz ProveedorAssets
    proveedores/           gateway (sprites con AI Gateway), spritecook, elevenlabs, suno + orden de preferencia
    servicio.ts            crearAsset(): cupo → proveedor → DB → Blob
  observabilidad/          Captura en la terminal, registro en Postgres y consultas del panel
drizzle/                   Migraciones SQL generadas
scripts/                   migrar (corre en el build), crear-docente, generar-tortuga, niveles (validador)
test/                      Tests de niveles y recorridos (npm test)
```

Los archivos con ★ son los que más se van a tocar para ajustar el juego, y no requieren saber de la infraestructura.

## Cómo fluye una partida

```
/jugar  ──iframe──►  /jugar/tortuga  (HTML de la tortuga + progreso + PORTAL + captura)
                              │
Chico escribe un comando      ▼
        ├── comando de la tortuga → corre en el navegador (tortuga, repetir, viborita...)
        │       └── al guardar → /api/tortuga → sync.ts traduce el nivel 0-5 al recorrido
        │                         y progression.ts suma llaves y sube de nivel
        │
        ├── preguntar ... → portal-ai.ts → /api/portal (solo con la llave "modo:ai")
        │                   prompt = base + modo del nivel + contexto del chico
        │                   tools = las que elige el nivel (proponerRegla, repreguntar...)
        │                   descuenta chispas (cupo) y suma tokens
        │
        ├── crear sprite ... → /api/assets → servicio.ts → proveedor → Vercel Blob
        │
        └── todo lo que aparece en pantalla → captura.ts → /api/eventos (panel docente)
```

## La progresión

Cómo se agregan y cambian niveles, cómo se arman distintas versiones y cómo entra la AI: **[docs/niveles.md](niveles.md)**.

Está definida como datos: un archivo por nivel en `src/game/niveles/catalogo/`, y recorridos en `src/game/recorridos/` que eligen y ordenan niveles. Cada nivel tiene un `objetivo` (lo que ve el chico con `pista`), las **llaves** que desbloquea y las **condiciones** para pasar. Una llave es un texto:

- `cmd:repetir`: un comando de la terminal.
- `modo:ai`, `modo:libre`: modos del asistente.
- `herramienta:sprite`, `herramienta:sonido`, `herramienta:musica`: tools que la AI puede usar.
- `premio:monitor-ambar`: cosméticos.

| Etapa | Niveles | Qué aprende | AI |
|---|---|---|---|
| 1. Comandos | 0 Tortuga · 1 Repetir · 2 Cajas · 3 Si · 4 Para siempre · 5 VIBORITA | Instrucciones, bucles, variables, condiciones, reglas de un juego | No |
| 2. La AI propone | 6 Preguntar · 7 Detective | Pedir bien, **predecir** antes de probar, revisar lo que dice la AI | Sí: solo propone reglas, nunca las aplica |
| 3. Assets | 8 Dibujos · 9 Sonidos y música | Iterar un pedido: cambiar una palabra y comparar | Sí: genera sprites, sonidos y música |
| 4. Creador | 10 Mi juego | Ciclo completo con feedback de otros | Sí: libre |

El servidor es la fuente de verdad: la terminal solo avisa lo que pasó, y `progression.ts` decide si se sube de nivel. Los contadores que manda el navegador no se verifican (un chico podría hacer trampa con las herramientas del navegador), y está bien así para un taller. El docente puede llevar a cualquiera a cualquier nivel con `desbloquearHasta()`.

## Datos (Postgres)

| Tabla | Para qué |
|---|---|
| `clases` | Un grupo del taller. |
| `usuarios` | Chicos y docentes. Usuario, nombre visible, hash del PIN, intentos fallidos, bloqueo, versión de sesión. |
| `progreso` | Una fila por chico: nivel actual, puntos, llaves desbloqueadas y `estado` (JSON con contadores y su juego: cajas, reglas de la viborita, forma de la tortuga). |
| `desafios` | Mejor resultado por desafío (estrellas, comandos usados, intentos). |
| `eventos` | Bitácora de todo: comandos, errores, subidas de nivel, uso de AI. Sirve para el panel docente y para medir cuánto tarda cada uno. |
| `actividad_actual` | Una fila por chico con lo último que hizo y su racha de errores. Alimenta la clase en vivo y el aviso de "trabado". |
| `resumen_dia` | Comandos, errores y tiempo activo por chico y por día (hora de Uruguay). El historial sin recorrer eventos crudos. |
| `conversaciones` / `mensajes` | Historial del asistente. Hoy sin uso (lo usaba el chat anterior a la tortuga); queda para la tarea T5. |
| `assets` | Cada sprite, sonido o música generado, con su prompt y `version_de` para ver cómo iteró el pedido. |
| `uso_ai` | Consumo por chico y por día: mensajes, tokens y assets. |
| `notas` | Anotador del chico: texto libre y nivel en que lo escribió. Se conservan entre clases; el docente las ve en la ficha del chico y las exporta. |

Migraciones: `npm run db:generate` después de cambiar `schema.ts`, y `npm run db:migrate` para aplicarlas.

## Login (usuario + PIN)

- El docente crea las cuentas de sus chicos desde `/docente`. No hay registro abierto, no se pide email ni ningún dato personal.
- El PIN es de 4 a 6 dígitos y se guarda con scrypt. Como un PIN corto se adivina fácil, después de 5 intentos fallidos la cuenta se bloquea 10 minutos.
- La sesión es una cookie `httpOnly` firmada que dura 30 días. Lleva un número de versión: si el docente cambia el PIN, sube la versión y se cierran todas las sesiones abiertas de ese chico.
- `proxy.ts` hace solo un chequeo rápido. La verificación real está en `lib/auth/dal.ts`, y toda página o API pasa por ahí.

## El asistente y los system prompts

El prompt se arma en capas (`src/ai/prompts/index.ts`):

1. **Base** (`base.ts`): quién es "Portal", cómo habla (español rioplatense, frases cortas), la pedagogía (no hacer el trabajo por el chico, pedir que prediga, una pregunta por vez si el pedido es vago) y las reglas de seguridad (no pedir datos personales, contenido apto, qué hacer si el chico cuenta algo preocupante).
2. **Modo del nivel** (`modos.ts`, elegido en `ai.modo` del nivel) más las `ai.instrucciones` propias del nivel, cómo predice el chico y qué partes le faltan al pedido según el pedidómetro.
3. **Contexto del chico**: nombre, nivel, objetivo, comandos que conoce (para que la AI no use comandos que no conoce) y el estado actual de su juego.

Las **tools** que ve la AI las elige el nivel (`ai.herramientas`), y las que generan assets además piden la llave y un proveedor con key (`herramientas.ts`). En el nivel 6 existen `proponerRegla` y `repreguntar`. `proponerRegla` que muestra la regla pero no la agrega: el chico la tiene que escribir. `crearSprite` aparece recién en el nivel 8, y solo si el proveedor tiene su key.

## Servicios de assets

Cada proveedor implementa `ProveedorAssets` (`generar`, y `consultar` para los trabajos largos). `proveedores/index.ts` define el orden de preferencia por tipo. Si a un proveedor le falta la key, queda apagado y la AI no ofrece esa herramienta. Así se puede arrancar con uno solo y sumar los demás después.

Estado hoy: los sprites salen del AI Gateway (`proveedores/gateway.ts`), con el modelo de `AI_IMAGE_MODEL` (por defecto `openai/gpt-image-2`); se apaga con `AI_SPRITES=no`. Es el único proveedor de sprites que funciona. SpriteCook es un esqueleto: queda apagado aunque se cargue `SPRITECOOK_API_KEY`, hasta que alguien termine la integración (T7) y cambie su `configurado()`. Los sonidos y la música también salen del AI Gateway (`proveedores/gateway-audio.ts`, modelos ElevenLabs `elevenlabs/sound-effects-v2` y `elevenlabs/music-v2.5`, cambiables con `AI_SONIDO_MODEL` y `AI_MUSICA_MODEL`; se apaga con `AI_AUDIO=no`). La integración directa con ElevenLabs (`ELEVENLABS_API_KEY`) queda de respaldo y está sin verificar. Suno es un esqueleto. Suno no tenía API pública oficial la última vez que se revisó; si sigue así, la música sale por ElevenLabs.

## Costos y límites

- Cupo diario por chico: `AI_MAX_MENSAJES_POR_DIA` (60) y `AI_MAX_ASSETS_POR_DIA` (10).
- `uso_ai` guarda los tokens por chico y por día para ver el gasto real.
- En el AI Gateway conviene poner además un presupuesto mensual como tope general.

## Decisiones abiertas

- **Archivos públicos o privados.** Hoy los assets se suben a Blob como públicos (URL difícil de adivinar). Si se quieren privados, hay que servirlos a través de la app.
- **Consentimiento de padres.** Antes de usarlo fuera de la clase y de tus hijos, conviene un texto de consentimiento y revisar qué se guarda de las conversaciones.
- **cacheComponents de Next 16** está apagado porque casi todo depende de la sesión. Se puede prender más adelante.

## Cómo levantarlo

1. En Vercel: crear el proyecto desde este repo y sumar **Neon** (Marketplace) y **Blob** (Storage). Eso crea `DATABASE_URL` y `BLOB_READ_WRITE_TOKEN`.
2. Agregar `SESSION_SECRET` (`openssl rand -base64 32`) y, si se quiere, `AI_MODEL`. En Vercel, el AI Gateway autentica solo; en local hace falta `AI_GATEWAY_API_KEY`.
3. Las migraciones se aplican solas en cada build (`scripts/migrar.mjs`, antes de `next build`). Si `PRIMER_DOCENTE_USUARIO` y `PRIMER_DOCENTE_PIN` están cargadas y no hay ningún docente, crea el primero.
4. Branches de Neon de los previews: la integración crea una branch `preview/<rama>` por cada preview de Vercel, y el plan gratis tiene un límite. `.github/workflows/limpiar-neon.yml` la borra cuando el PR se cierra o se mergea, y se puede correr a mano desde Actions para borrar las que quedaron (con `solo_listar` primero). Necesita el secreto `NEON_API_KEY` y la variable `NEON_PROJECT_ID` en el repo.
5. En local: `vercel env pull .env.local`, `npm install`, `npm run dev` y entrar en http://localhost:3000. Para crear otro docente a mano: `npm run crear-docente -- usuario Nombre 1234 "Clase 1"`.


## Observabilidad (panel docente)

- **Captura** (`src/observabilidad/captura.ts`): un script que se inyecta en la terminal y mira lo que aparece en pantalla. Cada línea con el prompt que el chico mandó con Enter abre un evento, y las líneas que contesta la terminal se le suman. La demo inicial no cuenta. Se manda por tandas (cada 5 s o 20 eventos, con keepalive al cerrar) a `POST /api/eventos`.
- **Registro** (`src/observabilidad/registrar.ts`): valida con zod, hace un insert de varias filas en `eventos` (tipo `comando`, `error` o `sesion`, con `clase_id` copiado) y actualiza `actividad_actual` y `resumen_dia`.
- **Panel**: `/docente` muestra la clase en vivo (se refresca cada 10 s) con estados ACTIVO, QUIETO (más de 2 min sin escribir), TRABADO (3 o más errores seguidos durante 5 min) y AFUERA, y los errores más comunes del día. `/docente/chico/[usuario]` muestra la terminal del chico tal como la vio, por día, con botón para reproducirla.
- **Retención**: Vercel Cron llama a `/api/cron/limpiar` todos los días (con `CRON_SECRET`) y borra los eventos de más de 90 días. Los resúmenes quedan.
- **Volumen esperado**: 300 a 600 eventos por chico por clase, unas 50 a 70 mil filas en todo el taller.
