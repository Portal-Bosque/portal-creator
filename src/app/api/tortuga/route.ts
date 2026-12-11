import { usuarioActual } from "@/lib/auth/dal";
import { EstadoTortuga, guardarTortuga } from "@/game/tortuga/sync";

/** La Terminal Tortuga manda acá su estado cada vez que guarda. Contesta si subió de nivel. */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const texto = await req.text();
  if (texto.length > 200_000) return new Response("Demasiado grande", { status: 413 });
  const r = EstadoTortuga.safeParse(JSON.parse(texto));
  if (!r.success) return new Response("Estado inválido", { status: 400 });
  return Response.json(await guardarTortuga(usuario.id, r.data));
}
