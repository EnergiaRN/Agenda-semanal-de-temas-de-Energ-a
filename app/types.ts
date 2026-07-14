export type Topic = {
  id: string;
  weekId: string;
  weekLabel: string;
  weekStart: string;
  scheduledDate: string;
  dayLabel: string;
  area: string;
  title: string;
  status: string;
  origin: string;
  source: string | null;
  updatedAt: string;
};

export const STATUSES = ["Planificado", "En producción", "Publicado", "No cumplido", "Postergado", "Cancelado"] as const;

export const AREAS = [
  "AMBIENTE",
  "DPA",
  "ENERGÍA ELÉCTRICA",
  "ENERGÍA EN TU HOGAR",
  "GENERAL",
  "HIDROCARBUROS",
  "MINERÍA",
  "PARQUES Y PUERTOS",
  "ÁREAS INDUSTRIALES",
] as const;

export function statusClass(status: string) {
  return `status status-${status.toLocaleLowerCase("es").replaceAll(" ", "-")}`;
}
