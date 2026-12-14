# Portal Creador

App para un taller donde chicos de 8 años en adelante aprenden a **iterar creando videojuegos**: probar, mirar qué pasó, cambiar una cosa y volver a probar. Primero con código (la Terminal Tortuga y el juego VIBORITA) y después pidiéndole cosas a una AI (PORTAL), que propone reglas y dibuja sprites.

En producción: **https://creator.casaportal.org**. Se publica sola cada vez que se mergea algo a `main`.

## Cómo está armada, en una frase

Una app Next.js 16 en Vercel donde el chico entra con usuario y PIN, juega la Terminal Tortuga (un HTML que la app sirve con su progreso ya cargado) y, al llegar a cierto nivel, se le suma PORTAL ahí mismo. El progreso, lo que escribe y lo que genera se guardan en Postgres (Neon) y Vercel Blob.

## Estructura

```
portal-creator/
├── src/
│   ├── game/                  EL JUEGO (lo que más se toca)
│   │   ├── niveles/catalogo/  ★ un archivo por nivel
│   │   ├── recorridos/        ★ versiones del juego: qué niveles y en qué orden
│   │   ├── desafios/catalogo/ ★ un archivo por desafío de figura
│   │   ├── guion/             intros guionadas (la aparición de PORTAL) y su motor
│   │   ├── pedidometro.ts     ★ partes de un buen pedido (QUÉ, CUÁNDO, CUÁNTO)
│   │   ├── tortuga/
│   │   │   ├── terminal.html  ★ el engine: Terminal Tortuga con VIBORITA, sin niveles adentro
│   │   │   ├── datos.ts       arma desde los niveles lo que el engine necesita
│   │   │   ├── html.ts        generado desde terminal.html, no se edita a mano
│   │   │   ├── portal-ai.ts   ★ comandos de PORTAL dentro de la tortuga
│   │   │   └── sync.ts        guarda el estado de la tortuga y revisa si sube
│   │   ├── levels.ts          expone el recorrido activo al resto de la app
│   │   ├── progression.ts     sube de nivel y reparte llaves
│   │   └── eventos.ts         tipos de eventos que manda la terminal
│   ├── ai/                    LA AI
│   │   ├── prompts/           ★ system prompts por capas (base, modos)
│   │   ├── herramientas.ts    tools que puede usar PORTAL según el nivel
│   │   ├── limites.ts         chispas: cupo diario por chico
│   │   └── modelo.ts          qué modelo usar (AI_MODEL)
│   ├── assets/                sprites, sonidos y música: proveedores + guardado en Blob
│   ├── app/                   PÁGINAS Y API (Next.js App Router)
│   │   ├── entrar/            login usuario + PIN
│   │   ├── jugar/             página del chico (iframe a /jugar/tortuga)
│   │   ├── docente/           panel docente: chicos, clase en vivo, terminal de cada chico
│   │   └── api/               tortuga, progreso, portal, assets, nivel, eventos, cron
│   ├── observabilidad/        captura lo que pasa en la terminal para el panel docente
│   ├── db/                    tablas (schema.ts) y conexión a Neon
│   ├── lib/auth/              sesión, PIN y quién está logueado
│   └── proxy.ts               sin sesión → /entrar
├── test/                      tests (npm test)
├── scripts/                   migrar (corre en cada build), validador de niveles, crear docente, generar tortuga
├── drizzle/                   migraciones SQL (generadas, no se editan a mano)
└── docs/
    ├── niveles.md             ★ guía para agregar y cambiar niveles
    ├── arquitectura.md        cómo funciona por dentro, datos, login, AI, observabilidad
    ├── tareas.md              tareas pendientes, en orden
    ├── prototipos/            maquetas HTML para diseñar (la app no las usa)
    └── taller/                material del taller (resumen en PDF)
```

★ = archivos de contenido del juego. Se pueden tocar sin saber de la infraestructura.

## Dónde toco para...

| Quiero... | Archivo | Después |
|---|---|---|
| Cambiar el objetivo, la pista o cómo se pasa un nivel | `src/game/niveles/catalogo/nXX-*.ts` | `npm run niveles` |
| Agregar un nivel nuevo | copiar un archivo de `catalogo/`, sumarlo en `src/game/niveles/index.ts` y en un recorrido | `npm run niveles`, ver [docs/niveles.md](docs/niveles.md) |
| Armar otra versión del juego (otro orden, menos niveles) | `src/game/recorridos/` | elegirla con `NEXT_PUBLIC_RECORRIDO` |
| Cambiar lo que dice PORTAL en la intro | `intro` del nivel (ej. `n06-preguntar.ts`) | `npm run niveles` |
| Cambiar cómo habla PORTAL o sus reglas de seguridad | `src/ai/prompts/base.ts` y `modos.ts` | probar en la app |
| Cambiar comandos, desafíos o VIBORITA de la tortuga | `src/game/tortuga/terminal.html` | `npm run tortuga` (regenera `html.ts`) |
| Cambiar comandos de PORTAL (`preguntar`, `crear sprite`...) | `src/game/tortuga/portal-ai.ts` | probar en la app |
| Cambiar el anotador (`nota`, `notas`, F3, exportar) | `src/game/tortuga/anotador.ts` y `src/game/notas.ts` | `npm test` |
| Cambiar las partes de un buen pedido | `src/game/pedidometro.ts` | `npm test` |
| Sumar o cambiar un proveedor de sprites o sonidos | `src/assets/proveedores/` | ver [arquitectura](docs/arquitectura.md#servicios-de-assets) |
| Cambiar el panel docente | `src/app/docente/` y `src/observabilidad/consultas.ts` | |
| Cambiar una tabla | `src/db/schema.ts` | `npm run db:generate` (la migración corre sola en el build) |

La tortuga también se puede abrir sola: abrí `src/game/tortuga/terminal.html` en el navegador y funciona sin la app (guarda el progreso en el navegador).

## Levantarla en tu compu

Necesitás Node 22.18 o más (los scripts corren TypeScript directo) y acceso al proyecto `portal-creator` en Vercel (pedíselo a Matias).

```bash
npm install
vercel env pull .env.local   # o copiá .env.example a .env.local y completalo
npm run dev                  # http://localhost:3000
```

Con un usuario docente podés saltar de nivel desde la terminal con `ir_nivel 8` para probar lo que estás tocando.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | La app en modo desarrollo |
| `npm run niveles` | Valida el catálogo y los recorridos, y muestra cada recorrido |
| `npm test` | Tests de niveles, recorridos y pedidómetro |
| `npm run typecheck` / `npm run lint` | Chequeo de tipos y estilo |
| `npm run build` | Migra la base y compila (lo mismo que hace Vercel) |
| `npm run tortuga` | Regenera `src/game/tortuga/html.ts` desde `terminal.html` |
| `npm run crear-docente -- usuario Nombre 1234 "Clase 1"` | Crea una cuenta de docente |

## Cómo trabajamos

1. Una rama por cambio y un pull request a `main`.
2. Antes de pedir revisión: `npm run niveles`, `npm test`, `npm run typecheck` y `npm run lint`.
3. Vercel arma un deploy de prueba en cada PR para verlo funcionando.
4. Al mergear a `main`, se publica en producción solo. Las migraciones de la base también corren solas.

## Más

- [docs/niveles.md](docs/niveles.md): cómo agregar o cambiar niveles, armar versiones y cómo entra la AI.
- [docs/arquitectura.md](docs/arquitectura.md): stack, datos, login, prompts, costos y observabilidad.
- [docs/tareas.md](docs/tareas.md): lo que falta, en orden.
- [docs/taller/resumen-taller.pdf](docs/taller/resumen-taller.pdf): resumen de una página del taller (6 encuentros de 90 minutos).
- `AGENTS.md`: instrucciones para agentes de código (Next 16 cambia APIs: leer `node_modules/next/dist/docs/` antes de tocar código).
