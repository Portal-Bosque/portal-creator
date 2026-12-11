import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requerirDocente } from "@/lib/auth/dal";
import { nivelPorId, rango } from "@/game/levels";
import Link from "next/link";
import { salir } from "../entrar/actions";
import { crearChico } from "./actions";

/**
 * Panel del docente (mínimo). TODO (tarea T8): desbloquear por clase, resetear PIN,
 * ver tiempos por nivel y las conversaciones con la AI.
 */
export default async function Docente() {
  const docente = await requerirDocente();
  const chicos = docente.claseId
    ? await db()
        .select({
          usuario: schema.usuarios.usuario,
          nombre: schema.usuarios.nombreVisible,
          nivel: schema.progreso.nivel,
          puntos: schema.progreso.puntos,
        })
        .from(schema.usuarios)
        .leftJoin(schema.progreso, eq(schema.progreso.usuarioId, schema.usuarios.id))
        .where(eq(schema.usuarios.claseId, docente.claseId))
        .orderBy(desc(schema.progreso.puntos))
    : [];

  const campo = "bg-transparent border border-fosforo px-2";
  return (
    <main className="p-6 max-w-3xl mx-auto w-full flex flex-col gap-6">
      <header className="flex justify-between items-center">
        <h1>PANEL DOCENTE · {docente.nombreVisible}</h1>
        <nav className="flex gap-3 opacity-80">
          <Link href="/jugar">[jugar]</Link>
          <form action={salir}>
            <button>[salir]</button>
          </form>
        </nav>
      </header>
      <table className="w-full text-left">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Nombre</th>
            <th>Nivel</th>
            <th>Rango</th>
          </tr>
        </thead>
        <tbody>
          {chicos.map((c) => (
            <tr key={c.usuario}>
              <td>{c.usuario}</td>
              <td>{c.nombre}</td>
              <td>{c.nivel ? nivelPorId(c.nivel).titulo : "sin empezar"}</td>
              <td>{rango(c.puntos ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <form action={crearChico} className="flex gap-2 flex-wrap">
        <input name="usuario" placeholder="usuario" required className={campo} />
        <input name="nombre" placeholder="nombre" required className={campo} />
        <input name="pin" placeholder="PIN (4-6 números)" pattern="\d{4,6}" required className={campo} />
        <button className="border border-fosforo px-2">CREAR CHICO</button>
      </form>
    </main>
  );
}
