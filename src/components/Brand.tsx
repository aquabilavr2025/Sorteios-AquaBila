import Link from "next/link";
import { Fish } from "lucide-react";

export function Brand({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link href="/" className={`brand-link${light ? " brand-light" : ""}`} aria-label="AquaBila — página inicial">
      <span className="brand-mark"><Fish size={23} strokeWidth={2} aria-hidden="true" /></span>
      <span className="brand-name">AquaBila{!compact && <span className="brand-section">Sorteios</span>}</span>
    </Link>
  );
}
