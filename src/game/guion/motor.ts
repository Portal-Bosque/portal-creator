/**
 * Motor de guiones: recorre los pasos y le dice a la terminal qué mostrar y qué esperar.
 * No sabe nada de React ni de la pantalla, así se puede testear y usar en cualquier terminal.
 *
 *   const g = new MotorGuion(nivel.intro, { nombre: "Sofi" });
 *   let r = g.avanzar();            // hasta el primer paso que espera al chico
 *   r = g.avanzar("abrir portal");  // con lo que escribió o el índice que eligió
 */
import type { EstiloLinea, Efecto, Guion, Paso } from "./tipos.ts";

export type Salida =
  | { tipo: "portal"; texto: string }
  | { tipo: "terminal"; texto: string; estilo: EstiloLinea }
  | { tipo: "tarjeta"; titulo: string; lineas: string[] }
  | { tipo: "efecto"; efecto: Efecto }
  | { tipo: "contar"; contador: string }
  | { tipo: "eco"; prompt: "terminal" | "portal"; texto: string };

export type Espera =
  | { tipo: "texto"; sugerencia: string; prompt: "terminal" | "portal"; libre: boolean }
  | { tipo: "eleccion"; opciones: string[] };

export type Paso_Resultado = { salida: Salida[]; espera: Espera | null; terminado: boolean };

export class MotorGuion {
  private i = 0;
  private readonly pasos: Guion;
  readonly variables: Record<string, string>;
  constructor(pasos: Guion, variables: Record<string, string> = {}) {
    this.pasos = pasos;
    this.variables = { ...variables };
  }

  private texto(t: string) {
    return t.replace(/\{(\w+)\}/g, (todo, k: string) => this.variables[k] ?? todo);
  }

  /** Lo que el chico tiene que hacer ahora, o null si no se está esperando nada. */
  get esperando(): Espera | null {
    const p = this.pasos[this.i];
    if (!p) return null;
    if (p.tipo === "esperar") {
      return { tipo: "texto", sugerencia: this.texto(p.sugerencia), prompt: p.prompt ?? "terminal", libre: !!p.libre };
    }
    if (p.tipo === "elegir") return { tipo: "eleccion", opciones: p.opciones.map((o) => this.texto(o.texto)) };
    return null;
  }

  /**
   * Avanza hasta el próximo paso que espera al chico (o hasta el final).
   * `entrada` responde al paso que se estaba esperando: texto, o el índice de la opción.
   */
  avanzar(entrada?: string | number): Paso_Resultado {
    const salida: Salida[] = [];
    const actual = this.pasos[this.i];
    if (actual && (actual.tipo === "esperar" || actual.tipo === "elegir")) {
      if (entrada === undefined) return { salida, espera: this.esperando, terminado: false };
      this.responder(actual, entrada, salida);
      this.i++;
    }
    while (this.i < this.pasos.length) {
      const p = this.pasos[this.i];
      if (p.tipo === "esperar" || p.tipo === "elegir") break;
      salida.push(this.mostrar(p));
      this.i++;
    }
    return { salida, espera: this.esperando, terminado: this.i >= this.pasos.length };
  }

  private responder(p: Extract<Paso, { tipo: "esperar" | "elegir" }>, entrada: string | number, salida: Salida[]) {
    if (p.tipo === "esperar") {
      const escrito = String(entrada).trim();
      const sugerencia = this.texto(p.sugerencia);
      const valor = p.libre ? escrito || sugerencia : sugerencia;
      if (p.guardarEn) this.variables[p.guardarEn] = valor;
      salida.push({ tipo: "eco", prompt: p.prompt ?? "terminal", texto: valor });
      return;
    }
    const k = Math.max(0, Math.min(p.opciones.length - 1, Number(entrada) || 0));
    if (p.guardarEn) this.variables[p.guardarEn] = p.opciones[k].texto;
    salida.push({ tipo: "portal", texto: this.texto(p.opciones[k].respuesta) });
  }

  private mostrar(p: Exclude<Paso, { tipo: "esperar" | "elegir" }>): Salida {
    switch (p.tipo) {
      case "portal":
        return { tipo: "portal", texto: this.texto(p.texto) };
      case "terminal":
        return { tipo: "terminal", texto: this.texto(p.texto), estilo: p.estilo ?? "normal" };
      case "tarjeta":
        return { tipo: "tarjeta", titulo: this.texto(p.titulo), lineas: p.lineas.map((l) => this.texto(l)) };
      case "efecto":
        return { tipo: "efecto", efecto: p.efecto };
      case "contar":
        return { tipo: "contar", contador: p.contador };
    }
  }
}
