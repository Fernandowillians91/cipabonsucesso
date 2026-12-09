import LoginForm from "@/components/login-form";
import AccessModeTabs from "@/components/access-mode-tabs";

export default function AdminLoginPage() {
  return (
    <main className="narrow-page">
      <AccessModeTabs activeMode="members" />
      <div className="page-heading">
        <div className="eyebrow">Área dos membros · acesso restrito</div>
        <h1>Entrar para editar</h1>
        <p>Entre com seu login no formato primeiro.último ou com o e-mail cadastrado. Use a senha que você definiu.</p>
      </div>
      <LoginForm />
    </main>
  );
}
