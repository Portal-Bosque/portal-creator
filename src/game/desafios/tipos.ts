/**
 * Qué es un desafío: una figura punteada que el chico tiene que copiar con la tortuga.
 * Cada desafío vive en su propio archivo en src/game/desafios/catalogo/ y un nivel lo abre
 * con `desafios: ["cuadrado"]`. Cuantos menos comandos use, más estrellas gana.
 */
export type Desafio = {
  /** Único y estable: las estrellas del chico se guardan con este id. */
  id: string;
  /** Lo que ve el chico: "Cuadrado". */
  nombre: string;
  /** El programa de la tortuga que dibuja la figura. Se dibuja punteado y es la solución de referencia. */
  programa: string;
  /** Con esta cantidad de comandos o menos gana ★★★ (con el doble, ★★). */
  mejor: number;
  /** Para el equipo: qué practica. No lo ve el chico. */
  paraQue?: string;
};

export const definirDesafio = (d: Desafio): Desafio => d;
