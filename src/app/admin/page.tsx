import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";
import { LoginForm } from "@/components/admin/LoginForm";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { isAuthenticated } from "@/lib/auth";

export const metadata: Metadata = { title: "Administração", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAuthenticated();
  return (
    <div className="admin-page">
      <header className="site-header">
        <div className="site-header-inner">
          <Brand />
          <Link className="back-link" href="/"><ArrowLeft size={16} aria-hidden="true" /> Voltar aos sorteios</Link>
        </div>
      </header>
      {authenticated ? <AdminDashboard /> : <main className="login-stage"><LoginForm /></main>}
    </div>
  );
}
