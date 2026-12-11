"use client";

import { useActionState } from "react";
import { entrar, type EstadoEntrar } from "./actions";

export function FormularioEntrar() {
  const [estado, accion, enviando] = useActionState<EstadoEntrar, FormData>(entrar, {});
  return (
    <form action={accion} className="flex flex-col gap-4 w-72">
      <label className="flex flex-col">
        USUARIO:
        <input name="usuario" autoComplete="username" autoCapitalize="none" required
          className="bg-transparent border border-fosforo px-2 outline-none" />
      </label>
      <label className="flex flex-col">
        PIN:
        <input name="pin" type="password" inputMode="numeric" pattern="\d{4,6}" autoComplete="current-password" required
          className="bg-transparent border border-fosforo px-2 outline-none tracking-[0.5em]" />
      </label>
      {estado.error && <p role="alert">{estado.error}</p>}
      <button disabled={enviando} className="border border-fosforo py-1 hover:bg-fosforo hover:text-fondo">
        {enviando ? "ENTRANDO..." : "ENTRAR >"}
      </button>
    </form>
  );
}
