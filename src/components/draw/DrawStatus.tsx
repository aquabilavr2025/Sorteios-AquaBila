import type { PublicDraw } from "@/types/draw";
import { formatDatePortugal, formatTicket } from "@/lib/utils";

export function DrawStatus({ draw }: { draw: PublicDraw | null }) {
  const title = !draw ? "Sem sorteio preparado"
    : draw.status === "WAITING" ? "A aguardar início"
    : draw.status === "SCHEDULED" ? "Sorteio agendado"
    : draw.status === "SPINNING" ? "Sorteio em curso" : "Sorteio concluído";
  return (
    <div className="preview-status" aria-live="polite">
      <strong>{title}</strong>
      {draw?.status === "COMPLETED" && draw.winningNumber != null && (
        <p>Número vencedor <b>#{formatTicket(draw.winningNumber)}</b>{draw.completedAt ? ` · ${formatDatePortugal(draw.completedAt)}` : ""}</p>
      )}
    </div>
  );
}
