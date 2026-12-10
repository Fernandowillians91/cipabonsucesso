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
    <html lang="pt-BR" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(()=>{try{const t=localStorage.getItem('cipa-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch{}})()" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

