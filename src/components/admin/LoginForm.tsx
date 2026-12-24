"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha ao iniciar sessão.");
      setPassword("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível iniciar sessão.");
    } finally { setLoading(false); }
  }

  return (
    <section className="login-panel">
      <h1>Entrar na administração</h1>
      <p className="panel-description">Gere os sorteios com a tua conta de administrador.</p>
      <form onSubmit={submit} className="admin-form">
        <div><Label htmlFor="username">Utilizador</Label><Input id="username" autoComplete="username" required maxLength={100} value={username} onChange={(event) => setUsername(event.target.value)} /></div>
        <div><Label htmlFor="password">Palavra-passe</Label><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
        {error && <div role="alert" className="admin-alert error"><CircleAlert size={16} /> {error}</div>}
        <Button type="submit" size="lg" disabled={loading}>{loading ? "A entrar..." : "Entrar"} <ArrowRight size={17} /></Button>
      </form>
    </section>
  );
}
