import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseConfig, getSupabaseServerSecretKey } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

const invalidCredentials = "Login ou senha inválidos.";

async function resolveAccountEmail(username: string, config: NonNullable<ReturnType<typeof getSupabaseConfig>>) {
  if (!/^[a-z0-9]+(?:\.[a-z0-9]+)+$/i.test(username)) {
    return { email: null, error: invalidCredentials, status: 401 };
  }

  const serverSecretKey = getSupabaseServerSecretKey();
  if (!serverSecretKey) {
    return { email: null, error: "O acesso por usuário aguarda uma configuração segura do servidor. Avise o administrador do site.", status: 503 };
  }

  const admin = createClient(config.url, serverSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: alias, error: aliasError } = await admin
    .from("login_aliases")
    .select("user_id")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (aliasError || !alias) return { email: null, error: invalidCredentials, status: 401 };
  const { data, error } = await admin.auth.admin.getUserById(alias.user_id);
  const email = data.user?.email;
  if (error || !email) return { email: null, error: invalidCredentials, status: 401 };
  return { email, error: null, status: 200 };
}

export async function POST(request: Request) {
  const config = getSupabaseConfig();
  if (!config) return NextResponse.json({ error: "O banco ainda não está conectado." }, { status: 503 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Informe o login e a senha." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password || username.length > 80 || password.length > 256) {
    return NextResponse.json({ error: "Informe o login e a senha." }, { status: 400 });
  }

  try {
    const resolved = await resolveAccountEmail(username, config);
    if (!resolved.email) return NextResponse.json({ error: resolved.error }, { status: resolved.status });

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "O login não está configurado." }, { status: 503 });

    const { error } = await supabase.auth.signInWithPassword({ email: resolved.email, password });
    if (error) return NextResponse.json({ error: invalidCredentials }, { status: 401 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Não foi possível entrar agora. Tente novamente." }, { status: 503 });
  }
}
