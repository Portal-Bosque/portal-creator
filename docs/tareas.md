# Tareas high level

En orden sugerido. Las primeras dejan algo usable con los chicos sin AI; la AI entra a partir de T6.

| # | Tarea | Qué incluye | Depende de |
|---|---|---|---|
| T1 | **Poner en marcha la infraestructura** | Proyecto en Vercel conectado al repo, Neon y Blob desde el Marketplace, `SESSION_SECRET`, correr la migración, crear tu cuenta de docente. Probar login con un chico de prueba. | — |
| T2 | **Cerrar el login** | Panel docente: resetear PIN (subiendo `version_sesion`), borrar chico, crear varios de una vez. Elegir avatar en vez de escribir usuario, para los más chicos. | T1 |
| T3 | **Terminal Tortuga en la app** | Hecho de otra forma: en vez de portarla a React, la app sirve la tortuga original (`src/game/tortuga/terminal.html`) en `/jugar/tortuga` con el progreso inyectado, y guarda su estado en `/api/tortuga`. | T1 |
| T4 | **Guardar el juego del chico** | Persistir en `progreso.estado.juego` las cajas, reglas de la viborita y premios elegidos, para que al volver la próxima clase esté todo como lo dejó. | T3 |
| T5 | **Conversaciones** | Retomar la última conversación al entrar, y un comando `historial` para ver las anteriores. | T1 |
| T6 | **Modo AI: preguntar y detective (niveles 6 y 7)** | Key del AI Gateway. Reproducir la intro de PORTAL con `MotorGuion` (definida en `niveles/catalogo/n06-preguntar.ts`), pedidómetro en vivo, tarjetas de repregunta y de "regla propuesta" con el paso de **predecir** ("¿qué creés que va a pasar?") antes de poder escribirla; contar `predicciones` y `errores_encontrados`. Afinar `prompts/base.ts`, `modos.ts` y las `ai.instrucciones` de cada nivel probando con tus hijos. Ver docs/niveles.md. | T3, T4 |
| T7 | **Servicios de assets** | Sprites: ya andan con el AI Gateway; opcional conectar SpriteCook como alternativa, verificar ElevenLabs (efectos y música), decidir Suno. Trabajos largos con `consultar` + polling. Comando `cargar imagen viborita` para usar el asset en el juego y `assets` para ver las versiones de un pedido. | T1, T3 |
| T8 | **Panel docente** | Hecho: clase en vivo, aviso de trabado, errores comunes y la terminal de cada chico (ver Observabilidad en arquitectura.md). Falta: ver nivel y tiempo por nivel de cada chico (desde `eventos`), desbloquear a toda la clase hasta un nivel, leer las conversaciones con la AI, ver el gasto del día. | T1 |
| T9 | **Seguridad y cuidado** | Moderación de entrada y salida (palabras, datos personales), tope de presupuesto en el AI Gateway, texto de consentimiento para padres, decidir si los assets son privados. Revisar los prompts con casos difíciles. | T6 |
| T10 | **Etapa 4: Mi juego** | Modo libre para armar un juego propio con reglas + assets, y una forma de compartirlo (link para jugar) para la clase 6. | T6, T7 |
| T11 | **Calidad** | Tests de `progression.ts` y `tortuga/sync.ts`, prueba de punta a punta del login y de subir de nivel, deploy de preview por PR. | T3 |

## Primer hito sugerido

T1 + T3 + T4: los chicos entran con su usuario y PIN, juegan la Terminal Tortuga y la viborita, y la próxima clase siguen donde quedaron. Eso ya reemplaza al HTML suelto, y es la base sobre la que se enciende la AI.
