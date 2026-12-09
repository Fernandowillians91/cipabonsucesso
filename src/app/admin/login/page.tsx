import LoginForm from "@/components/login-form";
import AccessModeTabs from "@/components/access-mode-tabs";

export default function AdminLoginPage() {
  return (
    <main className="narrow-page">
      <AccessModeTabs activeMode="members" />
      <div className="page-heading">
        <div className="eyebrow">Área dos membros · acesso restrito</div>
        <h1>Entrar para editar</h1>
        <p>Entre com o e-mail e a senha da sua conta. O administrador da base libera o acesso de edição.</p>
      </div>
      <LoginForm />
    </main>
  );
}

