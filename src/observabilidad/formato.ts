/** Formatos chicos que usan tanto el servidor como el navegador. */
export const ZONA_UY = "America/Montevideo";

export function hora(iso: string | Date) {
  return new Intl.DateTimeFormat("es-UY", { timeZone: ZONA_UY, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(iso));
}

export function hace(d: Date | null, ahora = Date.now()) {
  if (!d) return "nunca";
  const s = Math.max(0, Math.round((ahora - d.getTime()) / 1000));
  if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} días`;
}

export function duracion(segundos: number | null) {
  const m = Math.round((segundos ?? 0) / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
