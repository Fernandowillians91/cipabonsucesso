import Link from "next/link";

type AccessModeTabsProps = {
  activeMode: "visitor" | "members";
  visitorHref?: string;
};

export default function AccessModeTabs({ activeMode, visitorHref = "/" }: AccessModeTabsProps) {
  return (
    <nav className="access-mode-tabs" aria-label="Tipo de acesso">
      <Link className={activeMode === "visitor" ? "active" : ""} href={visitorHref} aria-current={activeMode === "visitor" ? "page" : undefined}>
        Visitante
      </Link>
      <Link className={activeMode === "members" ? "active" : ""} href="/admin" aria-current={activeMode === "members" ? "page" : undefined}>
        Membros
      </Link>
    </nav>
  );
}

