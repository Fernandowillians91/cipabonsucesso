import LoginForm from "@/components/login-form";
import AccessModeTabs from "@/components/access-mode-tabs";
import ThemeToggle from "@/components/theme-toggle";

export default function AdminLoginPage() {
  return (
    <main className="narrow-page">
      <div className="narrow-toolbar"><AccessModeTabs activeMode="members" /><ThemeToggle /></div>
      <div className="page-heading">
        <div className="eyebrow">Área dos membros · acesso restrito</div>
        <h1>Entrar para editar</h1>
        <p>Entre com seu login e a senha cadastrada.</p>
      </div>
      <LoginForm />
    </main>
  );
}

