import Link from "next/link";
import { requerirDocente } from "@/lib/auth/dal";
import { nivelPorId, rango } from "@/game/levels";
import { claseEnVivo, diaLocal, erroresDeLaClase, estadoDe, MINUTOS_TRABADO, type EstadoChico } from "@/observabilidad/consultas";
import { duracion, hace } from "@/observabilidad/formato";
import { salir } from "../entrar/actions";
import { crearChico } from "./actions";
import { Refrescar } from "./refrescar";

const ESTILO: Record<EstadoChico, { texto: string; clase: string }> = {
  trabado: { texto: "TRABADO", clase: "border-[#ff5f57] text-[#ff5f57]" },
  activo: { texto: "ACTIVO", clase: "border-fosforo" },
  quieto: { texto: "QUIETO", clase: "border-[#ffb52e] text-[#ffb52e]" },
  afuera: { texto: "AFUERA", clase: "border-fosforo/40 opacity-60" },
};
const ORDEN: EstadoChico[] = ["trabado", "quieto", "activo", "afuera"];

async function cargar(claseId: string | null) {
  const ahora = Date.now();
  if (!claseId) return { ahora, chicos: [], errores: [] };
  const [chicos, errores] = await Promise.all([claseEnVivo(claseId), erroresDeLaClase(claseId, diaLocal(new Date(ahora)))]);
  return { ahora, chicos, errores };
}

/** Panel del docente: la clase en vivo, los errores más comunes de hoy y el alta de chicos. */
export default async function Docente() {
  const docente = await requerirDocente();
  const { ahora, chicos, errores } = await cargar(docente.claseId);
  const lista = chicos
    .map((c) => ({ ...c, estado: estadoDe(c, ahora) }))
    .sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
  const trabados = lista.filter((c) => c.estado === "trabado").length;

  const campo = "bg-transparent border border-fosforo px-2";
  return (
    <main className="p-6 max-w-5xl mx-auto w-full flex flex-col gap-6">
      <Refrescar segundos={10} />
      <header className="flex justify-between items-center">
        <h1>PANEL DOCENTE · {docente.nombreVisible}</h1>
        <nav className="flex gap-3 opacity-80">
          {/* Es una descarga de un route handler, no una página: <Link> no corresponde. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/api/notas/exportar?clase=1&formato=md">[notas de la clase .md]</a>
          <Link href="/jugar">[jugar]</Link>
          <form action={salir}>
            <button>[salir]</button>
          </form>
        </nav>
      </header>

      <section className="flex flex-col gap-2">
        <h2>
          CLASE EN VIVO · {lista.filter((c) => c.estado !== "afuera").length} conectados
          {trabados > 0 && <span className="text-[#ff5f57]"> · {trabados} trabado{trabados > 1 ? "s" : ""}</span>}
        </h2>
        <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]">
          {lista.map((c) => {
            const e = ESTILO[c.estado];
            return (
              <Link key={c.id} href={`/docente/chico/${c.usuario}`} className={`border p-2 flex flex-col gap-1 hover:bg-fosforo/10 ${e.clase}`}>
                <div className="flex justify-between">
                  <span>{c.nombre}</span>
                  <span>{e.texto}</span>
                </div>
                <div className="opacity-80 text-sm">
                  {c.nivel ? nivelPorId(c.nivel).titulo : "sin empezar"} · {rango(c.puntos ?? 0)}
                </div>
                <div className="truncate text-sm">
                  {c.ultimaEntrada ? <>C:\&gt;{c.ultimaEntrada}</> : <span className="opacity-60">todavía no escribió nada</span>}
                </div>
                {c.estado === "trabado" && c.ultimoError && (
                  <div className="text-sm truncate" title={c.ultimoError}>
                    {c.rachaErrores} errores seguidos: {c.ultimoError}
                  </div>
                )}
                <div className="opacity-70 text-sm">
                  {hace(c.ultimaActividad, ahora)} · hoy {c.comandosHoy ?? 0} cmd, {c.erroresHoy ?? 0} err, {duracion(c.segundosHoy)}
                </div>
              </Link>
            );
          })}
        </div>
        <p className="opacity-60 text-sm">
          TRABADO = {MINUTOS_TRABADO} min o más con errores seguidos. QUIETO = más de 2 min sin escribir. Tocá un chico para ver su
          terminal.
        </p>
      </section>

      {errores.length > 0 && (
        <section className="flex flex-col gap-1">
          <h2>ERRORES MÁS COMUNES HOY</h2>
          {errores.map(([texto, n]) => (
            <div key={texto} className="text-sm">
              <span className="text-[#ff5f57]">{n}×</span> {texto}
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2>NUEVO CHICO</h2>
        <form action={crearChico} className="flex gap-2 flex-wrap">
          <input name="usuario" placeholder="usuario" required className={campo} />
          <input name="nombre" placeholder="nombre" required className={campo} />
          <input name="pin" placeholder="PIN (4-6 números)" pattern="\d{4,6}" required className={campo} />
          <button className="border border-fosforo px-2">CREAR CHICO</button>
        </form>
      </section>

      <p className="opacity-60 text-sm border-t border-fosforo/30 pt-3">
        Se guarda lo que cada chico envía con Enter y lo que la terminal le responde, para seguir su progreso. Solo lo ve el
        docente de la clase y se borra a los 90 días.
      </p>
    </main>
  );
}
