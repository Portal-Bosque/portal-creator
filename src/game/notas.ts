/** Anotador: reglas compartidas por la API y las pruebas, y el armado del archivo de exportación. */
export const MAX_TEXTO_NOTA = 2000;
export const MAX_NOTAS_POR_USUARIO = 500;

export type NotaExportable = { texto: string; nivel: string | null; creadaEn: Date };

/** Fecha corta en hora de Uruguay: 2026-12-14. */
const dia = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Montevideo" }).format(d);

/**
 * Arma el archivo para descargar. Markdown agrupa por día; texto plano es una lista simple.
 * `titulo` es el nombre del chico (ya viene del servidor, no del navegador).
 */
export function exportarNotas(notas: NotaExportable[], titulo: string, formato: "md" | "txt"): string {
  const orden = [...notas].sort((a, b) => a.creadaEn.getTime() - b.creadaEn.getTime());
  if (!orden.length) return formato === "md" ? `# Mis notas, ${titulo}\n\nTodavía no hay notas.\n` : `Mis notas, ${titulo}\n\nTodavía no hay notas.\n`;
  if (formato === "txt") {
    return `Mis notas, ${titulo}\n\n` + orden.map((n) => `[${dia(n.creadaEn)}${n.nivel ? ` · ${n.nivel}` : ""}]\n${n.texto}\n`).join("\n");
  }
  const porDia = new Map<string, NotaExportable[]>();
  for (const n of orden) porDia.set(dia(n.creadaEn), [...(porDia.get(dia(n.creadaEn)) ?? []), n]);
  let md = `# Mis notas, ${titulo}\n`;
  for (const [d, lista] of porDia) {
    md += `\n## ${d}\n`;
    for (const n of lista) md += `\n${n.nivel ? `*${n.nivel}*\n\n` : ""}${n.texto}\n`;
  }
  return md;
}

/** Todas las notas de una clase en un solo archivo: una sección por chico, en orden alfabético. */
export function exportarNotasDeClase(chicos: { nombre: string; notas: NotaExportable[] }[], clase: string, formato: "md" | "txt"): string {
  const orden = [...chicos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const partes = orden.map((c) => exportarNotas(c.notas, c.nombre, formato));
  return (formato === "md" ? `# Notas de la clase ${clase}\n\n` : `Notas de la clase ${clase}\n\n`) + (partes.join("\n---\n\n") || "No hay chicos en la clase.\n");
}
