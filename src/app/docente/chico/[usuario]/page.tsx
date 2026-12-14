import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirDocente } from "@/lib/auth/dal";
import { nivelPorId, rango } from "@/game/levels";
import { chicoPorUsuario, diaLocal, diasDeChico, erroresFrecuentes, notasDeChico, terminalDeChico, textoError } from "@/observabilidad/consultas";
import { duracion, ZONA_UY } from "@/observabilidad/formato";
import { Refrescar } from "../../refrescar";
import { Replay } from "./replay";

/** Lo que hizo un chico en un día, visto como su terminal. */
export default async function Chico(props: PageProps<"/docente/chico/[usuario]">) {
  const docente = await requerirDocente();
  const { usuario } = await props.params;
  const q = await props.searchParams;
  const chico = await chicoPorUsuario(decodeURIComponent(usuario));
  if (!chico || !docente.claseId || chico.claseId !== docente.claseId) notFound();

  const hoy = diaLocal(new Date());
  const diaPedido = typeof q.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q.dia) ? q.dia : null;
  const dias = await diasDeChico(chico.id);
  const dia = diaPedido ?? (dias.some((d) => d.dia === hoy) ? hoy : (dias[0]?.dia ?? hoy));
  const eventos = await terminalDeChico(chico.id, dia);
  const resumen = dias.find((d) => d.dia === dia);
  const notas = await notasDeChico(chico.id);
  const errores = erroresFrecuentes(eventos.filter((e) => e.tipo === "error").map((e) => textoError(e)));

  return (
    <main className="p-6 max-w-5xl mx-auto w-full flex flex-col gap-4 h-dvh">
      {dia === hoy && <Refrescar segundos={10} />}
      <header className="flex justify-between items-center">
        <h1>
          {chico.nombre} <span className="opacity-60">({chico.usuario})</span> · {chico.nivel ? nivelPorId(chico.nivel).titulo : "sin empezar"} ·{" "}
          {rango(chico.puntos ?? 0)}
        </h1>
        <Link href="/docente" className="opacity-80">
          [volver]
        </Link>
      </header>

      <nav className="flex gap-2 flex-wrap text-sm">
        {dias.length === 0 && <span className="opacity-60">Todavía no hay actividad guardada.</span>}
        {dias.map((d) => (
          <Link key={d.dia} href={`?dia=${d.dia}`} className={`border px-1 ${d.dia === dia ? "border-fosforo bg-fosforo/15" : "border-fosforo/40"}`}>
            {d.dia === hoy ? "hoy" : d.dia.slice(5).split("-").reverse().join("/")}
          </Link>
        ))}
      </nav>

      <div className="flex gap-6 flex-wrap text-sm">
        <span>{resumen?.comandos ?? 0} comandos</span>
        <span className="text-[#ff5f57]">{resumen?.errores ?? 0} errores</span>
        <span>{duracion(resumen?.segundosActivos ?? 0)} activo</span>
        {errores.length > 0 && (
          <span className="opacity-80">
            Error más repetido: {errores[0][1]}× {errores[0][0]}
          </span>
        )}
      </div>

      <Replay eventos={eventos} enVivo={dia === hoy} />

      <section className="flex flex-col gap-2 max-h-[30vh] overflow-y-auto border border-fosforo/40 p-2">
        <h2 className="flex gap-3 items-baseline">
          NOTAS DE {chico.nombre.toUpperCase()} · {notas.length}
          {notas.length > 0 && (
            <>
              <a href={`/api/notas/exportar?usuario=${encodeURIComponent(chico.usuario)}&formato=md`} className="text-sm opacity-80">
                [bajar .md]
              </a>
              <a href={`/api/notas/exportar?usuario=${encodeURIComponent(chico.usuario)}&formato=txt`} className="text-sm opacity-80">
                [bajar .txt]
              </a>
            </>
          )}
        </h2>
        {notas.length === 0 && <p className="opacity-60 text-sm">Todavía no anotó nada.</p>}
        {notas.map((n) => (
          <div key={n.id} className="text-sm border-b border-fosforo/20 pb-1">
            <span className="opacity-60">
              {new Intl.DateTimeFormat("es-UY", { timeZone: ZONA_UY, dateStyle: "short" }).format(n.creadaEn)}
              {n.nivel ? ` · ${nivelPorId(n.nivel).titulo}` : ""}
            </span>
            <div className="whitespace-pre-wrap break-words">{n.texto}</div>
          </div>
        ))}
      </section>
    </main>
  );
}
