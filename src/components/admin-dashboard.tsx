"use client";

import Link from "next/link";
import AccessModeTabs from "@/components/access-mode-tabs";
import AdminUserManagement from "@/components/admin-user-management";
import ThemeToggle from "@/components/theme-toggle";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Branch = { id: string; name: string; slug: string; role: string };
type RecordRow = Record<string, unknown>;
type Field = {
  name: string;
  label: string;
  type: "text" | "date" | "number" | "textarea" | "select" | "checkbox" | "file";
  options?: string[];
  required?: boolean;
  placeholder?: string;
};
type ModuleDefinition = {
  id: string;
  title: string;
  description: string;
  table: string;
  orderBy: string;
  fields: Field[];
  titleKey: string;
  detailKeys: string[];
};

const modules: ModuleDefinition[] = [
  {
    id: "meetings", title: "Reuniões", description: "Pautas, atas e participantes", table: "meetings", orderBy: "meeting_date",
    titleKey: "topic", detailKeys: ["meeting_date", "participants", "minutes", "is_public"],
    fields: [
      { name: "meeting_date", label: "Data da reunião", type: "date", required: true },
      { name: "topic", label: "Pauta ou tema", type: "text", required: true },
      { name: "participants", label: "Participantes", type: "number", required: true },
      { name: "minutes", label: "Ata ou resumo", type: "textarea", placeholder: "Registre os principais assuntos e decisões." },
      { name: "is_public", label: "Publicar na página aberta", type: "checkbox" },
    ],
  },
  {
    id: "action_plans", title: "Planos de ação", description: "Ações concluídas e demandas em acompanhamento", table: "action_plans", orderBy: "created_at",
    titleKey: "description", detailKeys: ["owner_name", "period_label", "due_date", "status", "is_public"],
    fields: [
      { name: "description", label: "Ação", type: "textarea", required: true },
      { name: "owner_name", label: "Responsável", type: "text" },
      { name: "period_label", label: "Período (ex.: Outubro/2026 ou 2026)", type: "text" },
      { name: "due_date", label: "Prazo", type: "date" },
      { name: "status", label: "Situação", type: "select", options: ["Aberta", "Em acompanhamento", "Concluída"] },
      { name: "is_public", label: "Publicar na página aberta", type: "checkbox" },
    ],
  },
  {
    id: "members", title: "Membros", description: "Titulares, suplentes, áreas e fotos", table: "members", orderBy: "name",
    titleKey: "name", detailKeys: ["representation", "membership_type", "job_title", "area", "is_public"],
    fields: [
      { name: "name", label: "Nome", type: "text", required: true },
      { name: "representation", label: "Representação", type: "select", options: ["", "Representantes dos empregados", "Representantes do empregador", "Apoio técnico"], required: true },
      { name: "membership_type", label: "Titularidade", type: "select", options: ["Titular", "Suplente", "Apoio técnico"], required: true },
      { name: "job_title", label: "Cargo", type: "text" },
      { name: "area", label: "Área de atuação", type: "text" },
      { name: "biography", label: "Biografia", type: "textarea" },
      { name: "photo", label: "Foto do membro", type: "file" },
      { name: "is_public", label: "Publicar na página aberta", type: "checkbox" },
    ],
  },
  {
    id: "highlights", title: "Destaques", description: "Fotos e banners da página inicial", table: "highlights", orderBy: "position",
    titleKey: "title", detailKeys: ["kind", "description", "is_public"],
    fields: [
      { name: "kind", label: "Formato", type: "select", options: ["banner", "photo"], required: true },
      { name: "title", label: "Título", type: "text", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "image", label: "Imagem", type: "file" },
      { name: "position", label: "Ordem de exibição", type: "number" },
      { name: "is_public", label: "Publicar na página aberta", type: "checkbox" },
    ],
  },
  {
    id: "safety_metrics", title: "Indicadores", description: "Dias sem acidente e recorde da base", table: "safety_metrics", orderBy: "updated_at",
    titleKey: "last_accident_date", detailKeys: ["record_days", "is_public"],
    fields: [
      { name: "last_accident_date", label: "Data do último acidente com perda de tempo", type: "date" },
      { name: "record_days", label: "Recorde em dias", type: "number" },
      { name: "is_public", label: "Exibir no painel público", type: "checkbox" },
    ],
  },
  {
    id: "reports", title: "Reportes", description: "Condições de insegurança e sugestões recebidas", table: "reports", orderBy: "created_at",
    titleKey: "report_type", detailKeys: ["priority", "area", "description", "reporter_name", "status", "created_at"],
    fields: [{ name: "status", label: "Situação do reporte", type: "select", options: ["Novo", "Em análise", "Em andamento", "Concluído"] }],
  },
];

const tabItems = [
  { id: "overview", label: "Visão geral", icon: "⌂" },
  { id: "meetings", label: "Reuniões", icon: "▤" },
  { id: "action_plans", label: "Planos de ação", icon: "✓" },
  { id: "members", label: "Membros", icon: "♙" },
  { id: "highlights", label: "Destaques", icon: "▧" },
  { id: "reports", label: "Reportes", icon: "✉" },
  { id: "safety_metrics", label: "Indicadores", icon: "＋" },
  { id: "users", label: "Usuários e acessos", icon: "♧" },
];

const detailLabels: Record<string, string> = {
  membership_type: "Titularidade", representation: "Representação", job_title: "Cargo", owner_name: "Responsável", due_date: "Prazo", period_label: "Período",
  record_days: "Recorde", reporter_name: "Relator", created_at: "Recebido", is_public: "Visibilidade",
  meeting_date: "Data", participants: "Participantes", priority: "Prioridade", status: "Situação",
  area: "Área", kind: "Formato", minutes: "Ata", description: "Descrição",
};

function displayValue(value: unknown, key: string) {
  if (value === null || value === undefined || value === "") return "Não informado";
  if (key === "is_public") return value ? "Publicado" : "Interno";
  if (key === "meeting_date" || key === "due_date" || key === "last_accident_date") {
    const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
    return Number.isNaN(date.valueOf()) ? String(value) : date.toLocaleDateString("pt-BR");
  }
  if (key === "created_at") return new Date(String(value)).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  if (key === "minutes" || key === "biography" || key === "description") return String(value).slice(0, 150) + (String(value).length > 150 ? "…" : "");
  if (key === "participants") return Number(value) > 0 ? `${String(value)} participante(s)` : "Participantes não informados";
  if (key === "record_days") return `${String(value)} dias de recorde`;
  return String(value);
}

function initialForm(definition: ModuleDefinition): Record<string, string | boolean> {
  return Object.fromEntries(definition.fields.filter((field) => field.type !== "file").map((field) => [
    field.name,
    field.type === "checkbox" ? field.name === "is_public" && definition.id === "safety_metrics" :
      field.type === "select" ? field.options?.[0] || "" :
        field.name === "participants" || field.name === "position" ? "0" : "",
  ]));
}

export default function AdminDashboard({ email, branches }: { email: string; branches: Branch[] }) {
  const router = useRouter();
  const [selectedBranchId, setSelectedBranchId] = useState(branches[0]?.id || "");
  const branch = branches.find((item) => item.id === selectedBranchId) || branches[0];
  const [activeTab, setActiveTab] = useState("overview");
  const activeModule = modules.find((item) => item.id === activeTab);
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [exportingReports, setExportingReports] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string | boolean>>({});
  const formIsOpen = Boolean(activeModule && ((editing === null && Object.keys(formValues).length > 0) || editing !== null));
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const canEdit = branch?.role === "admin" || branch?.role === "editor";
  const visitorHref = branch?.slug ? `/bases/${encodeURIComponent(branch.slug)}` : "/";
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  useEffect(() => {
    if (!branch) return;
    let cancelled = false;
    setLoading(true);
    setError("");

    async function load() {
      if (activeTab === "overview") {
        const results = await Promise.all(modules.map(async (item) => {
          const { count, error: queryError } = await supabase.from(item.table).select("id", { count: "exact", head: true }).eq("branch_id", branch.id);
          return { id: item.id, count: count || 0, error: queryError };
        }));
        if (!cancelled) {
          setCounts(Object.fromEntries(results.map((result) => [result.id, result.count])));
          const firstError = results.find((result) => result.error)?.error;
          if (firstError) setError("Não foi possível carregar alguns dados. Confira a migração SQL e as permissões dessa base.");
        }
      } else if (activeModule) {
        let query = supabase.from(activeModule.table).select("*").eq("branch_id", branch.id).order(activeModule.orderBy, { ascending: activeModule.id === "members" || activeModule.id === "highlights" });
        const { data, error: queryError } = await query.limit(100);
        if (!cancelled) {
          setRows((data || []) as RecordRow[]);
          if (queryError) setError("Não foi possível carregar este módulo. Confira as permissões e a conexão do banco.");
        }
      }
      if (!cancelled) setLoading(false);
    }

    void load();
    return () => { cancelled = true; };
  }, [activeTab, activeModule, branch, selectedBranchId, supabase]);

  useEffect(() => {
    if (!formIsOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { setEditing(null); setFormValues({}); setSelectedFile(null); } };
    const focusFrame = window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".admin-form-dialog-close")?.focus());
    window.addEventListener("keydown", closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; window.cancelAnimationFrame(focusFrame); window.removeEventListener("keydown", closeOnEscape); };
  }, [formIsOpen]);

  function startCreate() {
    if (!activeModule) return;
    setEditing(null);
    setFormValues(initialForm(activeModule));
    setSelectedFile(null);
    setNotice("");
    setError("");
  }

  function startEdit(row: RecordRow) {
    if (!activeModule) return;
    const values = initialForm(activeModule);
    for (const field of activeModule.fields) {
      if (field.type === "file") continue;
      const value = row[field.name];
      values[field.name] = field.type === "checkbox" ? Boolean(value) :
        field.type === "date" ? (value ? String(value).slice(0, 10) : "") :
          value === null || value === undefined ? "" : String(value);
    }
    setEditing(row);
    setFormValues(values);
    setSelectedFile(null);
    setNotice("");
    setError("");
  }

  function closeForm() {
    setEditing(null);
    setFormValues({});
    setSelectedFile(null);
  }

  async function loadCurrentRows() {
    if (!branch || !activeModule) return;
    setLoading(true);
    const { data, error: queryError } = await supabase.from(activeModule.table).select("*").eq("branch_id", branch.id).order(activeModule.orderBy, { ascending: activeModule.id === "members" || activeModule.id === "highlights" }).limit(100);
    setRows((data || []) as RecordRow[]);
    if (queryError) setError(queryError.message);
    setLoading(false);
  }

  async function exportReports() {
    if (!branch || activeModule?.id !== "reports" || exportingReports) return;
    setExportingReports(true);
    setError("");
    setNotice("");

    try {
      const exportedRows: RecordRow[] = [];
      const pageSize = 1000;
      let offset = 0;

      while (true) {
        const { data, error: queryError } = await supabase
          .from("reports")
          .select("report_type, priority, area, description, reporter_name, status, created_at")
          .eq("branch_id", branch.id)
          .order("created_at", { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (queryError) throw queryError;

        const pageRows = (data || []) as RecordRow[];
        exportedRows.push(...pageRows);
        if (pageRows.length < pageSize) break;
        offset += pageSize;
      }

      if (!exportedRows.length) throw new Error("Ainda não há reportes para exportar nesta base.");

      const columns: Array<{ title: string; value: (row: RecordRow) => unknown }> = [
        { title: "Base", value: () => branch.name },
        { title: "Data e hora do reporte", value: (row) => row.created_at ? new Date(String(row.created_at)).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "" },
        { title: "Tipo", value: (row) => row.report_type },
        { title: "Prioridade", value: (row) => row.priority },
        { title: "Área ou local", value: (row) => row.area },
        { title: "Descrição", value: (row) => row.description },
        { title: "Nome informado", value: (row) => row.reporter_name },
        { title: "Situação", value: (row) => row.status },
      ];
      const escapeCell = (value: unknown) => {
        let text = value === null || value === undefined ? "" : String(value);
        if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
        return `"${text.replace(/"/g, '""')}"`;
      };
      const csv = "\uFEFF" + [
        columns.map((column) => column.title),
        ...exportedRows.map((row) => columns.map((column) => column.value(row))),
      ].map((line) => line.map(escapeCell).join(";")).join("\r\n");

      const blobUrl = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const downloadLink = document.createElement("a");
      const exportDate = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
      }).format(new Date());
      downloadLink.href = blobUrl;
      downloadLink.download = `reportes-${branch.slug}-${exportDate}.csv`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      setNotice(`${exportedRows.length} reporte(s) exportado(s) em planilha CSV compatível com Excel.`);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Não foi possível exportar os reportes.");
    } finally {
      setExportingReports(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branch || !activeModule || !canEdit) return;
    setSaving(true);
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    const values: Record<string, unknown> = {};
    let uploadedAssetPath: string | null = null;
    let recordSaved = false;
    for (const field of activeModule.fields) {
      if (field.type === "file") continue;
      const value = form.get(field.name);
      if (field.type === "checkbox") values[field.name] = value === "on";
      else if (field.type === "number") {
        const numberValue = value === "" ? null : Number(value);
        if (numberValue !== null && (!Number.isFinite(numberValue) || numberValue < 0)) {
          setError("Informe um número igual ou maior que zero.");
          setSaving(false);
          return;
        }
        values[field.name] = numberValue;
      }
      else values[field.name] = String(value || "").trim() || null;
    }
    if (activeModule.id === "members") {
      if (values.representation === "Apoio técnico") values.membership_type = "Apoio técnico";
      else if (values.membership_type === "Apoio técnico") values.membership_type = "Titular";
    }

    try {
      const assetColumn = activeModule.id === "members" ? "photo_path" : activeModule.id === "highlights" ? "image_path" : null;
      const previousAssetPath = assetColumn && editing && typeof editing[assetColumn] === "string" ? String(editing[assetColumn]) : null;
      let nextAssetPath = previousAssetPath;
      if (selectedFile && (activeModule.id === "members" || activeModule.id === "highlights")) {
        if (values.is_public !== true) throw new Error("Para enviar uma imagem ao armazenamento público, marque a publicação deste registro.");
        if (selectedFile.size > 5 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 5 MB.");
        if (!["image/jpeg", "image/png", "image/webp"].includes(selectedFile.type)) throw new Error("Use uma imagem JPG, PNG ou WebP.");
        const ext = selectedFile.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "img";
        const path = `${branch.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("cipa-public-media").upload(path, selectedFile, { upsert: false, contentType: selectedFile.type });
        if (uploadError) throw new Error("A imagem não foi enviada. Verifique as permissões do bucket público.");
        uploadedAssetPath = path;
        if (assetColumn) values[assetColumn] = path;
        nextAssetPath = path;
      } else if (assetColumn && values.is_public === false && previousAssetPath) {
        values[assetColumn] = null;
        nextAssetPath = null;
      }

      if (activeModule.id === "safety_metrics") {
        const query = supabase.from(activeModule.table);
        const response = editing
          ? await query.update({ ...values, updated_at: new Date().toISOString() }).eq("branch_id", branch.id)
          : await query.insert({ ...values, branch_id: branch.id });
        if (response.error) throw response.error;
      } else if (editing) {
        const { error: updateError } = await supabase.from(activeModule.table).update(values).eq("id", editing.id).eq("branch_id", branch.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from(activeModule.table).insert({ ...values, branch_id: branch.id });
        if (insertError) throw insertError;
      }

      recordSaved = true;
      let cleanupWarning = false;
      if (assetColumn && previousAssetPath && previousAssetPath !== nextAssetPath) {
        const { error: removeAssetError } = await supabase.storage.from("cipa-public-media").remove([previousAssetPath]);
        cleanupWarning = Boolean(removeAssetError);
      }
      closeForm();
      setNotice(cleanupWarning ? "Informação salva; a imagem antiga ainda precisa ser removida do armazenamento." : "Informação salva.");
      await loadCurrentRows();
    } catch (saveError) {
      if (uploadedAssetPath && !recordSaved) {
        await supabase.storage.from("cipa-public-media").remove([uploadedAssetPath]);
      }
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar as alterações.");
    } finally {
      setSaving(false);
    }
  }

  async function removeRow(row: RecordRow, confirmationMessage = "Excluir este registro?"): Promise<boolean> {
    if (!branch || !activeModule || !canEdit || !window.confirm(confirmationMessage)) return false;
    const { error: deleteError } = await supabase.from(activeModule.table).delete().eq("id", row.id).eq("branch_id", branch.id);
    if (deleteError) {
      setError("Não foi possível excluir este registro.");
      return false;
    }
    else {
      const assetPath = activeModule.id === "members" ? row.photo_path : activeModule.id === "highlights" ? row.image_path : null;
      let cleanupWarning = false;
      if (typeof assetPath === "string") {
        const { error: removeAssetError } = await supabase.storage.from("cipa-public-media").remove([assetPath]);
        cleanupWarning = Boolean(removeAssetError);
      }
      setNotice(cleanupWarning ? "Registro excluído; a imagem precisa ser removida do armazenamento." : "Registro excluído.");
      await loadCurrentRows();
      return true;
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  function startModule(id: string) {
    setActiveTab(id);
    setRows([]);
    closeForm();
    setNotice("");
    setError("");
  }

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-title"><img src="/brand/cipa-bonsucesso-logo.png" alt="" /><div><h1>Gestão da CIPA</h1><p>{email}</p></div></div>
        <div className="admin-top-actions">
          {branches.length > 1 ? <select className="admin-branch-select" aria-label="Selecionar base" value={branch?.id || ""} onChange={(event) => { setSelectedBranchId(event.target.value); setActiveTab("overview"); setRows([]); closeForm(); }}>
            {branches.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.role === "admin" ? "Admin" : item.role === "editor" ? "Editor" : "Consulta"}</option>)}
          </select> : branch ? <span className="admin-branch-select">{branch.name} · {branch.role === "admin" ? "Admin" : branch.role === "editor" ? "Editor" : "Consulta"}</span> : null}
          <AccessModeTabs activeMode="members" visitorHref={visitorHref} />
          <ThemeToggle />
          <button className="button" type="button" onClick={signOut}>Sair</button>
        </div>
      </header>

      {!branches.length ? <section className="panel">
        <div className="eyebrow">Acesso sem base</div><h2>Associe esta conta a uma base</h2>
        <p>O usuário autenticado ainda não possui uma associação. Um administrador do projeto deve criar a base e vinculá-la à conta pela área SQL do Supabase.</p>
      </section> : <div className="admin-layout">
        <aside className="admin-sidebar"><nav className="admin-nav" aria-label="Módulos administrativos">
          {tabItems.filter((item) => item.id !== "users" || branch?.role === "admin").map((item) => <button key={item.id} type="button" className={`admin-tab ${activeTab === item.id ? "active" : ""}`} onClick={() => startModule(item.id)} aria-current={activeTab === item.id ? "page" : undefined}><span className="admin-tab-icon">{item.icon}</span><span>{item.label}</span></button>)}
        </nav></aside>

        <section className="admin-main">
          {activeTab === "overview" ? <div className="panel">
            <div className="admin-main-heading"><div><div className="eyebrow">Painel administrativo · {branch?.name}</div><h2>Visão geral</h2><p>Gerencie as informações desta base em módulos independentes.</p></div></div>
            {!canEdit ? <p className="admin-hint">Seu perfil pode consultar os dados. Para cadastrar ou editar, solicite ao administrador o acesso de membro editor.</p> : null}
            {error ? <p className="form-message error" role="alert">{error}</p> : null}
            {loading ? <div className="admin-loading">Carregando dados…</div> : <div className="admin-overview-grid">{modules.map((item) => <button type="button" className="admin-stat" key={item.id} onClick={() => startModule(item.id)}><span>{item.title}</span><strong>{counts[item.id] ?? 0}</strong></button>)}</div>}
            <div className="admin-toolbar"><p>Os dados publicados aparecem na área aberta do site.</p><Link className="button" href={visitorHref}>Abrir página pública</Link></div>
          </div> : activeTab === "users" && branch?.role === "admin" ? <AdminUserManagement key={branch.id} branchId={branch.id} /> : activeModule ? <div className="panel">
            <div className="admin-main-heading"><div><div className="eyebrow">{branch?.name} · módulo</div><h2>{activeModule.title}</h2><p>{activeModule.description}</p></div>
              {activeModule.id === "reports" ? <button className="button button-primary" type="button" onClick={() => void exportReports()} disabled={loading || exportingReports || rows.length === 0} title="Baixar todos os reportes desta base em CSV compatível com Excel" aria-label="Exportar reportes para planilha compatível com Excel">{exportingReports ? "Preparando planilha…" : "⇩ Exportar planilha"}</button> : canEdit && (activeModule.id !== "safety_metrics" || rows.length === 0) ? <button className="button button-primary" type="button" onClick={startCreate}>＋ Adicionar</button> : null}
            </div>
            {!canEdit ? <p className="admin-hint">Este perfil tem acesso de consulta. Solicite ao administrador o acesso de membro editor para alterar os dados.</p> : null}
            {notice ? <p className="form-message success" role="status">{notice}</p> : null}
            {error ? <p className="form-message error" role="alert">{error}</p> : null}

            {formIsOpen && activeModule && typeof document !== "undefined" ? createPortal(
              <div className="admin-form-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
                <section className="admin-form-wrap admin-form-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-form-title">
                  <div className="admin-form-dialog-heading"><h3 id="admin-form-title">{editing ? "Editar registro" : activeModule.id === "reports" ? "Atualizar situação" : "Novo registro"}</h3><button className="admin-form-dialog-close" type="button" onClick={closeForm} aria-label="Fechar formulário">×</button></div>
                  {error ? <p className="form-message error" role="alert">{error}</p> : null}
              <form onSubmit={save}>
                <div className="form-grid">{activeModule.fields.map((field) => {
                  const value = formValues[field.name];
                  if (field.type === "file") return <div className="field full" key={field.name}><label htmlFor={field.name}>{field.label}</label><input id={field.name} type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setSelectedFile(event.target.files?.[0] || null)} />{selectedFile ? <small>{selectedFile.name}</small> : null}</div>;
                  if (field.type === "checkbox") return <label className="checkbox-field field full" htmlFor={field.name} key={field.name}><input id={field.name} name={field.name} type="checkbox" checked={Boolean(value)} onChange={(event) => setFormValues((previous) => ({ ...previous, [field.name]: event.target.checked }))} />{field.label}</label>;
                  if (field.type === "textarea") return <div className="field full" key={field.name}><label htmlFor={field.name}>{field.label}</label><textarea id={field.name} name={field.name} required={field.required} value={String(value || "")} onChange={(event) => setFormValues((previous) => ({ ...previous, [field.name]: event.target.value }))} placeholder={field.placeholder} /></div>;
                  if (field.type === "select") return <div className="field" key={field.name}><label htmlFor={field.name}>{field.label}</label><select id={field.name} name={field.name} required={field.required} value={String(value || "")} onChange={(event) => setFormValues((previous) => ({ ...previous, [field.name]: event.target.value }))}>{field.options?.map((option) => <option value={option} key={option}>{option === "" ? "Selecione" : option === "photo" ? "Foto" : option === "banner" ? "Banner" : option}</option>)}</select></div>;
                  return <div className="field" key={field.name}><label htmlFor={field.name}>{field.label}</label><input id={field.name} name={field.name} type={field.type} min={field.type === "number" ? "0" : undefined} required={field.required} value={String(value || "")} onChange={(event) => setFormValues((previous) => ({ ...previous, [field.name]: event.target.value }))} placeholder={field.placeholder} /></div>;
                })}</div>
                <div className="form-actions">{activeModule.id === "members" && editing && canEdit ? <button className="button button-danger" type="button" onClick={async () => { const removed = await removeRow(editing, `Excluir ${String(editing.name)} da lista de membros?`); if (removed) closeForm(); }}>Excluir membro</button> : null}<button className="button" type="button" onClick={closeForm}>Cancelar</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Salvando…" : activeModule.id === "reports" ? "Atualizar situação" : "Salvar"}</button></div>
                  </form>
                </section>
              </div>,
              document.body,
            ) : null}

            {loading ? <div className="admin-loading">Carregando registros…</div> : rows.length ? <div className="admin-list">{rows.map((row) => {
              const photoPath = activeModule.id === "members" ? row.photo_path : activeModule.id === "highlights" ? row.image_path : null;
              const photoUrl = typeof photoPath === "string" ? supabase.storage.from("cipa-public-media").getPublicUrl(photoPath).data.publicUrl : null;
              const details = activeModule.detailKeys.map((key) => `${detailLabels[key] || key}: ${displayValue(row[key], key)}`).join(" · ");
              return <article className="admin-record" key={String(row.id)}>
                <div className="admin-record-copy">{photoUrl ? <img className="admin-record-photo" src={photoUrl} alt="" /> : null}<strong>{displayValue(row[activeModule.titleKey], activeModule.titleKey)}</strong><p>{details}</p></div>
                {canEdit ? <div className="admin-record-actions"><button className="button" type="button" onClick={() => startEdit(row)}>Editar</button>{activeModule.id !== "reports" ? <button className="button button-danger" type="button" onClick={() => void removeRow(row)}>Excluir</button> : null}</div> : null}
              </article>;
            })}</div> : !loading ? <div className="empty-state">{activeModule.id === "reports" ? "Ainda não há reportes para esta base." : "Ainda não há registros neste módulo. Use “Adicionar” para começar."}</div> : null}
          </div> : null}
        </section>
      </div>}
    </main>
  );
}

