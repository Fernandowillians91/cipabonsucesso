"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseConfig } from "@/lib/supabase/config";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const configured = Boolean(getSupabaseConfig());

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured) {
      setError("Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY para ativar o login.");
      return;
    }
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: String(form.get("login") || ""),
          password: String(form.get("password") || ""),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Não foi possível entrar.");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao entrar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <div className="form-grid">
        <div className="field full"><label htmlFor="login">Login ou e-mail</label><input id="login" name="login" type="text" autoComplete="username" placeholder="fernando.barbosa ou seu e-mail" required /></div>
        <div className="field full"><label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
      </div>
      <div className="form-actions"><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Entrando…" : "Entrar"}</button></div>
      {error ? <p className="form-message error" role="alert">{error}</p> : null}
    </form>
  );
}
