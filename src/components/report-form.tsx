"use client";

import { useState, type FormEvent } from "react";

export default function ReportForm({ branchSlug }: { branchSlug: string }) {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSaving(true);
    setMessage("");
    setMessageType("");
    const form = new FormData(formElement);
    const payload = {
      branchSlug,
      type: String(form.get("type") || ""),
      priority: String(form.get("priority") || "Normal"),
      area: String(form.get("area") || ""),
      description: String(form.get("description") || ""),
      reporterName: String(form.get("reporterName") || ""),
    };
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível enviar o registro.");
      formElement.reset();
      setMessage("Registro enviado à comissão.");
      setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível enviar o registro.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="type">Tipo de registro</label>
          <select id="type" name="type" required>
            <option value="Condição de insegurança">Condição de insegurança</option>
            <option value="Sugestão">Sugestão</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="priority">Prioridade</label>
          <select id="priority" name="priority">
            <option>Normal</option>
            <option>Atenção</option>
            <option>Urgente</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="area">Área ou local</label>
          <input id="area" name="area" maxLength={120} placeholder="Ex.: pátio, escritório, setor" />
        </div>
        <div className="field full">
          <label htmlFor="description">Descrição</label>
          <textarea id="description" name="description" required maxLength={5000} placeholder="Descreva a situação ou a sugestão." />
        </div>
        <div className="field full">
          <label htmlFor="reporterName">Nome (opcional)</label>
          <input id="reporterName" name="reporterName" maxLength={120} />
        </div>
      </div>
      <div className="form-actions"><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Enviando…" : "Enviar à CIPA"}</button></div>
      {message ? <p className={"form-message " + messageType} role="status">{message}</p> : null}
    </form>
  );
}
