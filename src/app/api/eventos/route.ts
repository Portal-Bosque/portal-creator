import { usuarioActual } from "@/lib/auth/dal";
import { Lote, registrarLote } from "@/observabilidad/registrar";

/** La terminal manda acá, por tandas, lo que el chico escribe y lo que la terminal le contesta. */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const texto = await req.text();
  if (texto.length > 150_000) return new Response("Demasiado grande", { status: 413 });
  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    return new Response("JSON inválido", { status: 400 });
  }
  const r = Lote.safeParse(cuerpo);
  if (!r.success) return new Response("Tanda inválida", { status: 400 });
  await registrarLote(usuario, r.data);
  return new Response(null, { status: 204 });
}
