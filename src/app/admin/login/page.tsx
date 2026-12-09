import Link from "next/link";
import LoginForm from "@/components/login-form";

export default function AdminLoginPage() {
  return (
    <main className="narrow-page">
      <Link className="back-link" href="/">← Voltar ao site</Link>
      <div className="page-heading">
        <div className="eyebrow">Acesso restrito</div>
        <h1>Entrar na administração</h1>
        <p>Use o e-mail e a senha cadastrados para sua conta de administrador.</p>
      </div>
      <LoginForm />
    </main>
  );
}