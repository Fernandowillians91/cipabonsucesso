"use client";

import { useEffect, useState, type FormEvent } from "react";

type PanelUser = {
  username: string;
  role: "admin" | "editor" | "viewer";
  createdAt: string;
};

function roleLabel(role: PanelUser["role"]) {
  if (role === "admin") return "Admin mestre";
  if (role === "editor") return "Membro editor";
  return "Somente consulta";
}

export default function AdminUserManagement({ branchId }: { branchId: string }) {
  const [users, setUsers] = useState<PanelUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/admin/users?branchId=${encodeURIComponent(branchId)}`, { cache: "no-store" });
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Não foi possível carregar os usuários.");
        if (!cancelled) setUsers(Array.isArray(result?.users) ? result.users as PanelUser[] : []);
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar os usuários.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadUsers();
    return () => { cancelled = true; };
  }, [branchId, reloadKey]);

  async function addUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          username: String(values.get("username") || ""),
          email: String(values.get("email") || ""),
          password: String(values.get("password") || ""),
          role: String(values.get("role") || "editor"),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Não foi possível criar o usuário.");

      form.reset();
      setFormOpen(false);
      setNotice(`Login ${result.user.username} criado e autorizado nesta base.`);
      setReloadKey((key) => key + 1);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível criar o usuário.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel">
      <div className="admin-main-heading">
        <div>
          <div className="eyebrow">Controle do acesso · base atual</div>
          <h2>Usuários e acessos</h2>
          <p>Cadastre logins autorizados para consultar ou editar as informações da CIPA.</p>
        </div>
        <button className="button button-primary" type="button" onClick={() => { setFormOpen((open) => !open); setError(""); setNotice(""); }}>
          {formOpen ? "Fechar cadastro" : "＋ Adicionar usuário"}
        </button>
      </div>

      <p className="admin-hint">O acesso é feito somente pelo login e pela senha. O e-mail é necessário para criar a conta no Supabase, mas não funciona como login.</p>
      {notice ? <p className="form-message success" role="status">{notice}</p> : null}
      {error ? <p className="form-message error" role="alert">{error}</p> : null}

      {formOpen ? <div className="admin-form-wrap">
        <h3>Novo usuário</h3>
        <form onSubmit={addUser}>
          <div className="form-grid">
            <div className="field"><label htmlFor="new-username">Login</label><input id="new-username" name="username" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} pattern="[A-Za-z0-9]+(\.[A-Za-z0-9]+)+" placeholder="nome.sobrenome" maxLength={80} required /></div>
            <div className="field"><label htmlFor="new-role">Perfil de acesso</label><select id="new-role" name="role" defaultValue="editor"><option value="editor">Membro editor</option><option value="viewer">Somente consulta</option></select></div>
            <div className="field full"><label htmlFor="new-user-email">E-mail de cadastro</label><input id="new-user-email" name="email" type="email" autoComplete="off" placeholder="Usado só no cadastro do Supabase" maxLength={254} required /></div>
            <div className="field full"><label htmlFor="new-user-password">Senha inicial</label><input id="new-user-password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={256} required /><small>Use no mínimo 10 caracteres e compartilhe a senha com a pessoa por um canal seguro.</small></div>
          </div>
          <div className="form-actions"><button className="button" type="button" onClick={() => setFormOpen(false)}>Cancelar</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Criando…" : "Criar acesso"}</button></div>
        </form>
      </div> : null}

      <div className="admin-list" aria-live="polite">
        {loading ? <div className="admin-loading">Carregando usuários…</div> : users.length ? users.map((user) => (
          <article className="admin-record" key={`${user.username}:${user.role}`}>
            <div className="admin-record-copy"><strong>{user.username || "Login não cadastrado"}</strong><p>{roleLabel(user.role)}</p></div>
          </article>
        )) : !error ? <div className="empty-state">Ainda não há usuários vinculados a esta base.</div> : null}
      </div>
    </div>
  );
}

