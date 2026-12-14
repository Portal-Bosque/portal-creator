# Descripción de los niveles

Resumen para el equipo docente del recorrido `taller` (niveles n0 a n10): qué comandos se aprenden, qué desafío tiene cada nivel y qué lógica se destraba. Fuente: `src/game/niveles/catalogo/` y los desafíos de `src/game/tortuga/terminal.html`. Para modificar niveles, ver [niveles.md](niveles.md).

Los niveles 0 a 5 se juegan con los desafíos propios de la tortuga. Los niveles 6 a 10 los maneja PORTAL (la AI).

## Etapa 1: Comandos (sin AI)

### Nivel 0, La tortuga (`n0-tortuga`)

- **Comandos:** `ayuda`, `avanzar`, `retroceder`, `derecha`, `izquierda`, `color`, `limpiar`, `pista`.
- **Desafío:** hacer 25 movimientos o giros y dibujar con 3 colores distintos.
- **Lógica que se destraba:** perderle el miedo a la terminal: escribir, equivocarse y ver que no pasa nada. Los comandos se descubren con ayuda.

### Nivel 1, Repetir (`n1-repetir`)

- **Comandos:** `repetir`, `desafio`, `levantar`, `bajar`, `grosor`, `centro`, `forma`.
- **Desafío:** usar `repetir` con 3 cantidades de vueltas distintas (por ejemplo 3, 4 y 6) y usarlo 8 veces. En el catálogo, el nivel se pasa dibujando un cuadrado con 3 estrellas.
- **Lógica que se destraba:** el primer bucle. El desafío da más estrellas con menos comandos, así que descubren que repetir ahorra trabajo.
- **Premio:** forma "nave".

### Nivel 2, Cajas / variables (`n2-cajas`)

- **Comandos:** `lado = 50` (crear una caja), `escribir`, `variables`, `velocidad`.
- **Desafío:** crear o cambiar cajas 6 veces y cambiar una dentro de un `repetir` (por ejemplo `lado = lado + 5`). En el catálogo, el nivel se pasa dibujando la espiral.
- **Lógica que se destraba:** variables como cajas con nombre. Son las mismas cajas (velocidad, largo) que después cambia la viborita.
- **Premio:** monitor ámbar.

### Nivel 3, Si (`n3-si`)

- **Comandos:** `si ... [ ] sino [ ]`, `tocando_borde`, `azar`.
- **Desafío:** usar `si` 6 veces, usar un `si` con `sino`, y hacer que la tortuga detecte que toca el borde.
- **Lógica que se destraba:** condiciones. El `si` es la base de las reglas de la viborita y de lo que después propone PORTAL.
- **Premio:** forma "tortuga".

### Nivel 4, Para siempre (`n4-bucle`)

- **Comandos:** `por_siempre`, `aprender`, `esperar`.
- **Desafío:** enseñarle 2 palabras nuevas a la tortuga con `aprender` y usarlas 5 veces.
- **Lógica que se destraba:** bucles infinitos y funciones propias. La idea de que un juego es algo que corre todo el tiempo.
- **Premio:** monitor blanco.

### Nivel 5, VIBORITA.EXE (`n5-viborita`)

- **Comandos:** `juego viborita`, `reglas`, `regla`, `borrar_regla`, `crecer`, `perder_vida`, `nueva_manzana`, `fin_del_juego`, `bip`, `pausa`, `salir`. Sensores: `come_manzana`, `choca_pared`, `choca_cola`.
- **Desafío:** escribir 3 reglas propias para la viborita.
- **Lógica que se destraba:** el primer juego de verdad. Cambiar reglas a mano y ver el efecto es iterar sin AI, que es lo que después se hace con PORTAL.
- **Premio:** forma "estrella".

## Etapa 2: AI

### Nivel 6, Preguntale a PORTAL (`n6-preguntar`)

- **Comandos:** `abrir portal`, `preguntar <pedido>`, `predigo 1`, `chispas`.
- **Desafío:** pedirle una regla a PORTAL, predecir qué va a pasar antes de usarla, y hacerlo 3 veces.
- **Lógica que se destraba:** `modo:ai`, o sea la AI y el texto libre en la terminal. Se aprende a pensar qué pedir y cómo (QUÉ, CUÁNDO, CUÁNTO), a predecir antes de probar y a cambiar una sola cosa por vez.
- **Intro fija (sin AI):**
  1. La terminal falla (glitch) y el chico escribe `abrir portal`.
  2. PORTAL despierta y pregunta el nombre.
  3. Las "tres verdades": no es una persona, a veces se equivoca, propone y el chico decide.
  4. Las chispas: energía diaria. Cada pregunta gasta una, así que pedir bien es ahorrar.
- **Cómo funciona:** el pedidómetro prende QUÉ, CUÁNDO y CUÁNTO mientras el chico escribe. Si el pedido es vago, PORTAL repregunta con 3 interpretaciones. Si está claro, propone una regla con `proponerRegla` y el chico la escribe él. PORTAL nunca la aplica.

### Nivel 7, Detective de errores (`n7-detective`)

- **Comandos:** `detective <tema>`.
- **Desafío:** PORTAL da 3 reglas y una tiene un error escondido (condición al revés, caja mal escrita, corchete faltante). Hay que encontrar el error en 3 propuestas.
- **Lógica que se destraba:** leer con ojo crítico lo que propone una AI. Refuerza la segunda verdad: PORTAL se equivoca aunque suene segura.

## Etapa 3: Assets

### Nivel 8, Dibujos con AI (`n8-sprites`)

- **Comandos:** `crear sprite <cómo es>`, y después `cargar imagen viborita` o `manzana` para ponerlo en el juego.
- **Desafío:** crear el dibujo del personaje y mejorarlo cambiando el pedido al menos una vez.
- **Lógica que se destraba:** `herramienta:sprite`. El pedidómetro pasa a QUÉ ES, CÓMO ES y ESTILO. Un pedido también se itera: el mismo ciclo que con las reglas, pero con imágenes.

### Nivel 9, Sonidos y música (`n9-sonidos`)

- **Comandos:** sin comando propio definido todavía. Abre `herramienta:sonido` y `herramienta:musica`.
- **Desafío:** ponerle un sonido y una música al juego (contador `sonidos_en_juego` en 2).
- **Lógica que se destraba:** describir algo que no se ve, lo que obliga a buscar palabras más precisas para pedir.

## Etapa 4: Creador

### Nivel 10, Mi juego (`n10-mi-juego`)

- **Comandos:** todos los anteriores, con chat abierto.
- **Desafío:** armar el propio juego, probarlo, pedir feedback y mejorarlo. No tiene condiciones para pasar, por ser el último nivel.
- **Lógica que se destraba:** `modo:libre`, con todas las herramientas (reglas, sprites, sonido, música) y predicción libre. Se usa todo junto y se suma el feedback de otros al ciclo.

## Pendientes

Según [niveles.md](niveles.md), todavía falta que el juego compare solo la predicción con lo que pasó, y usar `detective` (nivel 7) y los sonidos (nivel 9) desde la terminal. Esos dos niveles están definidos en datos pero no son completamente jugables hoy.
