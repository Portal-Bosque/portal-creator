# Creador de Videojuegos

Material para un taller donde chicos de 8 años en adelante aprenden a **iterar creando videojuegos**: probar, recibir feedback y mejorar. En el camino aprenden conceptos básicos de programación (variables, `si`, repeticiones) y a usar herramientas de IA para música, sprites y sonidos.

## Formato

- 6 encuentros de 90 minutos, uno por semana.
- Clases 1 a 3: conceptos de programación con la Terminal Tortuga.
- Clases 4 a 6: cada chico arma su propio juego con ayuda de IA (Suno para música, un creador de sprites, ElevenLabs para voces y efectos).
- Éxito: cada chico termina un juego jugable, lo muestra y entiende el ciclo probar → feedback → mejorar.

## Terminal Tortuga

[`terminal-tortuga/index.html`](terminal-tortuga/index.html) es una terminal estilo DOS de fósforo verde que corre en el navegador, sin instalar nada. Se abre el archivo y listo.

- Comandos en castellano para mover una tortuga que dibuja (`avanzar 100`, `derecha 90`, ...). `ayuda` muestra lo que hay y se va descubriendo de a poco.
- Niveles 0 a 5 con desafíos; `pista` muestra el progreso. Rangos por puntos y premios por nivel.
- `desafio 1` a `desafio 7`: copiar una figura punteada, con 1 a 3 estrellas según cuántos comandos se usaron.
- `juego viborita`: el juego de la viborita armado con **cajas** (velocidad, largo, puntaje, vidas) y **reglas** con `si` que los chicos pueden leer, cambiar y borrar (`reglas`, `regla si ...`, `borrar regla N`, `reglas originales`).
- Comandos para el docente: `desbloquear N`, `reiniciar`.

## Portal Creador (la app)

La Terminal Tortuga se está convirtiendo en una app tipo chat para chicos, con login de usuario y PIN, progreso guardado y un asistente con AI que se desbloquea al avanzar. Stack de Vercel: Next.js, Neon Postgres, AI SDK + AI Gateway, Vercel Blob.

- [`docs/arquitectura.md`](docs/arquitectura.md): cómo está armada y cómo levantarla.
- [`docs/tareas.md`](docs/tareas.md): tareas high level, en orden.
- [`docs/niveles.md`](docs/niveles.md): cómo agregar o cambiar niveles, armar otras versiones del juego y cómo entra la AI.
- [`docs/prototipos/intro-portal.html`](docs/prototipos/intro-portal.html): prototipo navegable de la aparición de PORTAL.

## Documentos

- [`docs/resumen-taller.pdf`](docs/resumen-taller.pdf): resumen de una página del taller.
