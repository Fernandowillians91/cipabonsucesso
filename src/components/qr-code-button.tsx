"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";

export default function QrCodeButton({ href }: { href: string }) {
  const [open, setOpen] = useState(false);
  const [targetUrl, setTargetUrl] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  function openDialog() {
    setTargetUrl(new URL(href, window.location.origin).toString());
    setOpen(true);
  }

  function closeDialog() {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        window.requestAnimationFrame(() => triggerRef.current?.focus());
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const dialog = open && targetUrl && typeof document !== "undefined"
    ? createPortal(
      <div className="qr-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
        <section className="qr-dialog" role="dialog" aria-modal="true" aria-labelledby="qr-dialog-title">
          <div className="qr-dialog-heading">
            <div><span className="eyebrow">Compartilhe a página</span><h2 id="qr-dialog-title">QR Code do site</h2></div>
            <button className="qr-close" type="button" onClick={closeDialog} ref={closeRef} aria-label="Fechar QR Code">×</button>
          </div>
          <div className="qr-code-frame"><QRCodeSVG value={targetUrl} size={232} level="M" includeMargin bgColor="#ffffff" fgColor="#12352d" /></div>
          <p className="qr-url">{targetUrl}</p>
          <a className="button button-primary qr-open-link" href={targetUrl} target="_blank" rel="noreferrer">Abrir site</a>
        </section>
      </div>,
      document.body,
    )
    : null;

  return <>
    <button className="header-action qr-trigger" type="button" onClick={openDialog} ref={triggerRef} aria-label="Abrir QR Code do site" aria-haspopup="dialog" aria-expanded={open}>
      <span aria-hidden="true">▦</span><span className="qr-trigger-label">QR Code</span>
    </button>
    {dialog}
  </>;
}

