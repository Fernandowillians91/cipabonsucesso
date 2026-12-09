import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "CIPA Bonsucesso",
  description: "Destaques e informações de segurança da CIPA.",
  icons: { icon: "/brand/cipa-bonsucesso-logo.png", shortcut: "/brand/cipa-bonsucesso-logo.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

