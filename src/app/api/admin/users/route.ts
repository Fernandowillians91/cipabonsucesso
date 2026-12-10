import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseConfig, getSupabaseServerSecretKey } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

const usernamePattern = /^[a-z0-9]+(?:\.[a-z0-9]+)+$/;
const branchIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Authorization = { admin: SupabaseClient; userId: string } | { response: NextResponse };

async function authorizeBranchAdmin(branchId: string): Promise<Authorization> {
  const config = getSupabaseConfig();
  if (!config) return { response: NextResponse.json({ error: "O banco não está conectado." }, { status: 503 }) };

  const session = await createSupabaseServerClient();
  if (!session) return { response: NextResponse.json({ error: "O acesso não está configurado." }, { status: 503 }) };

  const { data: authData, error: authError } = await session.auth.getUser();
  if (authError || !authData.user) return { response: NextResponse.json({ error: "Entre com uma conta autorizada." }, { status: 401 }) };

  const { data: membership, error: membershipError } = await session
    .from("branch_memberships")
    .select("role")
    .eq("branch_id", branchId)
    .eq("user_id", authData.user.id)
    .maybeSingle();

  if (membershipError || membership?.role !== "admin") {
    return { response: NextResponse.json({ error: "Somente o admin mestre desta base pode gerenciar usuários." }, { status: 403 }) };
  }

  const serverSecretKey = getSupabaseServerSecretKey();
  if (!serverSecretKey) {
    return { response: NextResponse.json({ error: "O cadastro de usuários aguarda uma configuração segura do servidor." }, { status: 503 }) };
  }

  const admin = createClient(config.url, serverSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { admin, userId: authData.user.id };
}

export async function GET(request: Request) {
  const branchId = new URL(request.url).searchParams.get("branchId") || "";
  if (!branchIdPattern.test(branchId)) {
    return NextResponse.json({ error: "Selecione uma base válida." }, { status: 400 });
  }

  try {
    const authorized = await authorizeBranchAdmin(branchId);
    if ("response" in authorized) return authorized.response;

    const { data: memberships, error: membershipError } = await authorized.admin
      .from("branch_memberships")
      .select("user_id, role, created_at")
      .eq("branch_id", branchId)
      .order("created_at", { ascending: true });

    if (membershipError) return NextResponse.json({ error: "Não foi possível carregar os usuários desta base." }, { status: 500 });
    const userIds = (memberships || []).map((membership) => membership.user_id);
    if (!userIds.length) return NextResponse.json({ users: [] });

    const { data: aliases, error: aliasError } = await authorized.admin
      .from("login_aliases")
      .select("user_id, username")
      .in("user_id", userIds);
    if (aliasError) return NextResponse.json({ error: "Não foi possível carregar os logins desta base." }, { status: 500 });

    const usernameByUserId = new Map((aliases || []).map((alias) => [alias.user_id, alias.username]));
    const users = (memberships || []).map((membership) => ({
      username: usernameByUserId.get(membership.user_id) || "",
      role: membership.role,
      createdAt: membership.created_at,
    })).sort((left, right) => left.username.localeCompare(right.username, "pt-BR"));

    return NextResponse.json({ users });
  } catch {
    return NextResponse.json({ error: "Não foi possível carregar os usuários agora." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Confira os dados do usuário." }, { status: 400 });
  }

  const branchId = typeof body.branchId === "string" ? body.branchId : "";
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role = body.role === "viewer" ? "viewer" : body.role === "editor" ? "editor" : "";

  if (!branchIdPattern.test(branchId) || !usernamePattern.test(username) || username.length > 80) {
    return NextResponse.json({ error: "Use um login no formato nome.sobrenome." }, { status: 400 });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Informe um e-mail válido para cadastrar a conta no Supabase. Ele não será o login." }, { status: 400 });
  }
  if (password.length < 10 || password.length > 256) {
    return NextResponse.json({ error: "A senha inicial deve ter pelo menos 10 caracteres." }, { status: 400 });
  }
  if (!role) return NextResponse.json({ error: "Escolha o perfil de acesso." }, { status: 400 });

  try {
    const authorized = await authorizeBranchAdmin(branchId);
    if ("response" in authorized) return authorized.response;

    const { data: existingAlias, error: existingAliasError } = await authorized.admin
      .from("login_aliases")
      .select("user_id")
      .eq("username", username)
      .maybeSingle();
    if (existingAliasError) return NextResponse.json({ error: "Não foi possível validar o login escolhido." }, { status: 500 });
    if (existingAlias) return NextResponse.json({ error: "Este login já está em uso." }, { status: 409 });

    const { data: created, error: createError } = await authorized.admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (createError || !created.user) {
      return NextResponse.json({ error: "Não foi possível criar a conta. Verifique se o e-mail já está cadastrado." }, { status: 409 });
    }

    const { error: aliasInsertError } = await authorized.admin
      .from("login_aliases")
      .insert({ username, user_id: created.user.id });
    if (aliasInsertError) {
      await authorized.admin.auth.admin.deleteUser(created.user.id);
      return NextResponse.json({ error: aliasInsertError.code === "23505" ? "Este login já está em uso." : "Não foi possível salvar o login." }, { status: aliasInsertError.code === "23505" ? 409 : 500 });
    }

    const { error: membershipInsertError } = await authorized.admin
      .from("branch_memberships")
      .insert({ user_id: created.user.id, branch_id: branchId, role });
    if (membershipInsertError) {
      await authorized.admin.auth.admin.deleteUser(created.user.id);
      return NextResponse.json({ error: "A conta foi revertida porque não foi possível vinculá-la à base." }, { status: 500 });
    }

    return NextResponse.json({ user: { username, role } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Não foi possível cadastrar o usuário agora." }, { status: 503 });
  }
}

