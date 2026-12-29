import type { PublicDraw } from "../types/draw.ts";

export function publicDrawLabel(draw: PublicDraw | null): string {
  if (!draw) return "À espera do próximo sorteio";
  if (draw.status === "WAITING") return "Sorteio a preparar";
  if (draw.status === "SCHEDULED") return "Sorteio agendado";
  if (draw.status === "SPINNING") return "Sorteio em direto";
  return "Sorteio concluído";
}
