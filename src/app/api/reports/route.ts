import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

const allowedTypes = new Set(["Condição de insegurança", "Sugestão"]);
const allowedPriorities = new Set(["Normal", "Atenção", "Urgente"]);

export async function POST(request: Request) {
  const config = getSupabaseConfig();
  if (!config) {
    return NextResponse.json({ error: "O banco ainda não está conectado." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const branchSlug = typeof body.branchSlug === "string" ? body.branchSlug.trim() : "";
  const type = typeof body.type === "string" ? body.type.trim() : "";
  const priority = typeof body.priority === "string" ? body.priority.trim() : "Normal";
  const area = typeof body.area === "string" ? body.area.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const reporterName = typeof body.reporterName === "string" ? body.reporterName.trim() : "";

  if (!branchSlug || !allowedTypes.has(type) || !allowedPriorities.has(priority) || description.length < 5 || description.length > 5000) {
    return NextResponse.json({ error: "Confira o tipo, a prioridade e a descrição do registro." }, { status: 400 });
  }
  if (area.length > 120 || reporterName.length > 120) {
    return NextResponse.json({ error: "Algum campo excedeu o limite permitido." }, { status: 400 });
  }

  const supabase = createClient(config.url, config.publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id")
    .eq("slug", branchSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (branchError || !branch) {
    return NextResponse.json({ error: "A base selecionada não está disponível." }, { status: 404 });
  }

  const { error } = await supabase.from("reports").insert({
    branch_id: branch.id,
    report_type: type,
    priority,
    area: area || null,
    description,
    reporter_name: reporterName || null,
  });

  if (error) {
    return NextResponse.json({ error: "O reporte não foi salvo. Verifique se a migração e as políticas RLS foram aplicadas." }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
