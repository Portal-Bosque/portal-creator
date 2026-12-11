import { FormularioEntrar } from "./formulario";

export default function Entrar() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center gap-8">
      <pre className="text-center">{`PORTAL CREADOR v0.1\n(C) Taller de videojuegos`}</pre>
      <FormularioEntrar />
    </main>
  );
}
