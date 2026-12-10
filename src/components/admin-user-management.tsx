"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";

type PanelUser = {
  userId: string;
  username: string;
  description: string;
  role: "admin" | "editor" | "viewer";
  createdAt: string;
  isCurrentUser: boolean;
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
  const [removingUserId, setRemovingUserId] = useState("");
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

  useEffect(() => {
    if (!formOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setFormOpen(false); };
    const focusFrame = window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".admin-user-form-close")?.focus());
    window.addEventListener("keydown", closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; window.cancelAnimationFrame(focusFrame); window.removeEventListener("keydown", closeOnEscape); };
  }, [formOpen]);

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

  async function removeUser(user: PanelUser) {
    const confirmation = user.role === "admin"
      ? ""
      : `Remover o acesso de ${user.username || "este usuário"} à base atual?\n\nA conta será mantida. Se esta for a única base vinculada, o login também será desativado. A conta mestre não pode ser removida.`;
    if (!confirmation || !window.confirm(confirmation)) return;

    setRemovingUserId(user.userId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchId, userId: user.userId }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Não foi possível remover o acesso.");
      setNotice(typeof result.warning === "string" ? result.warning : result.loginDisabled
        ? `Acesso de ${user.username} removido. O login foi desativado porque não havia outra base vinculada.`
        : `Acesso de ${user.username} removido desta base. O acesso às demais bases continua ativo.`);
      setReloadKey((key) => key + 1);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Não foi possível remover o acesso.");
      setReloadKey((key) => key + 1);
    } finally {
      setRemovingUserId("");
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
        <button className="button button-primary" type="button" onClick={() => { setFormOpen(true); setError(""); setNotice(""); }}>
          ＋ Adicionar usuário
        </button>
      </div>

      <p className="admin-hint">O acesso é feito somente pelo login e pela senha. O e-mail é necessário para criar a conta no Supabase, mas não funciona como login.</p>
      {notice ? <p className="form-message success" role="status">{notice}</p> : null}
      {error ? <p className="form-message error" role="alert">{error}</p> : null}

      {formOpen && typeof document !== "undefined" ? createPortal(
        <div className="admin-form-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className="admin-form-wrap admin-form-dialog admin-user-form-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-user-form-title">
            <div className="admin-form-dialog-heading"><h3 id="admin-user-form-title">Novo usuário</h3><button className="admin-form-dialog-close admin-user-form-close" type="button" onClick={() => setFormOpen(false)} aria-label="Fechar formulário">×</button></div>
            {error ? <p className="form-message error" role="alert">{error}</p> : null}
            <form onSubmit={addUser}>
          <div className="form-grid">
            <div className="field"><label htmlFor="new-username">Login</label><input id="new-username" name="username" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} pattern="[A-Za-z0-9]+(\.[A-Za-z0-9]+)+" placeholder="nome.sobrenome" maxLength={80} required /></div>
            <div className="field"><label htmlFor="new-role">Perfil de acesso</label><select id="new-role" name="role" defaultValue="editor"><option value="editor">Membro editor</option><option value="viewer">Somente consulta</option></select></div>
            <div className="field full"><label htmlFor="new-user-email">E-mail de cadastro</label><input id="new-user-email" name="email" type="email" autoComplete="off" placeholder="Usado só no cadastro do Supabase" maxLength={254} required /></div>
            <div className="field full"><label htmlFor="new-user-password">Senha inicial</label><input id="new-user-password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={256} required /><small>Use no mínimo 10 caracteres e compartilhe a senha com a pessoa por um canal seguro.</small></div>
          </div>
          <div className="form-actions"><button className="button" type="button" onClick={() => setFormOpen(false)}>Cancelar</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Criando…" : "Criar acesso"}</button></div>
            </form>
          </section>
        </div>,
        document.body,
      ) : null}

      <div className="admin-list" aria-live="polite">
        {loading ? <div className="admin-loading">Carregando usuários…</div> : users.length ? users.map((user) => (
          <article className="admin-record" key={user.userId}>
            <div className="admin-record-copy">
              <strong>{user.username || "Login não cadastrado"}</strong>
              <p>{roleLabel(user.role)}{user.description ? ` · ${user.description}` : ""}</p>
            </div>
            {user.role !== "admin" ? <div className="admin-record-actions">
              <button className="button button-danger" type="button" onClick={() => void removeUser(user)} disabled={Boolean(removingUserId)}>
                {removingUserId === user.userId ? "Removendo…" : "Remover acesso"}
              </button>
            </div> : null}
          </article>
        )) : !error ? <div className="empty-state">Ainda não há usuários vinculados a esta base.</div> : null}
      </div>
    </div>
  );
}

