import Link from "next/link";
import { Fish } from "lucide-react";

export function Brand() {
  return (
    <Link href="/" className="brand-link" aria-label="AquaBila — página inicial">
      <span className="brand-mark"><Fish size={23} strokeWidth={2} aria-hidden="true" /></span>
      <span className="brand-name">AquaBila<span className="brand-section">Sorteios</span></span>
    </Link>
  );
}
