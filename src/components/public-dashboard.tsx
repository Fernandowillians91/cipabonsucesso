"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { PublicDashboardData, PublicMember } from "@/lib/data/types";
import AccessModeTabs from "@/components/access-mode-tabs";
import ThemeToggle from "@/components/theme-toggle";
import QrCodeButton from "@/components/qr-code-button";

const memberGroups = [
  { representation: "Representantes dos empregados", membershipType: "Titular", title: "Representantes dos empregados · titulares" },
  { representation: "Representantes dos empregados", membershipType: "Suplente", title: "Representantes dos empregados · suplentes" },
  { representation: "Representantes do empregador", membershipType: "Titular", title: "Representantes do empregador · titulares" },
  { representation: "Representantes do empregador", membershipType: "Suplente", title: "Representantes do empregador · suplentes" },
  { representation: "Apoio técnico", membershipType: "Apoio técnico", title: "Apoio técnico" },
];

export type DashboardSection = "destaques" | "visao-geral" | "reunioes" | "planos-de-acao" | "membros" | "creditos";

const sectionCopy: Record<DashboardSection, { label: string; title: string; description: string; icon: string }> = {
  destaques: { label: "Destaques", title: "Segurança em foco", description: "Campanhas, ações da base e informações importantes da CIPA.", icon: "✦" },
  "visao-geral": { label: "Visão geral", title: "Visão geral da CIPA", description: "Indicadores e um resumo do acompanhamento da comissão.", icon: "▦" },
  reunioes: { label: "Reuniões", title: "Reuniões da CIPA", description: "Atas e pautas publicadas pela comissão.", icon: "◷" },
  "planos-de-acao": { label: "Planos de ação", title: "Planos de ação", description: "Ações preventivas e melhorias em acompanhamento.", icon: "✓" },
  membros: { label: "Membros", title: "Membros da CIPA", description: "Conheça os representantes da base.", icon: "♙" },
  creditos: { label: "Créditos", title: "Créditos", description: "", icon: "©" },
};

function normalizeSearch(value: string) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function MemberCard({ member }: { member: PublicMember }) {
  return <article className="public-card member-card">
    {member.photoUrl ? <img src={member.photoUrl} alt={`Foto de ${member.name}`} /> : <div className="member-placeholder" aria-hidden="true">{member.name.slice(0, 1).toUpperCase()}</div>}
    <div className="public-card-meta">{member.area ? <span>{member.area}</span> : null}</div>
    <h3>{member.name}</h3>{member.jobTitle ? <p>{member.jobTitle}</p> : null}{member.biography ? <p className="member-bio">{member.biography}</p> : null}
  </article>;
}

export default function PublicDashboard({ data, activeSection = "destaques" }: { data: PublicDashboardData; activeSection?: DashboardSection }) {
  const branchHomeHref = data.connectionMode === "live" ? `/bases/${encodeURIComponent(data.branchSlug)}` : "/";
  const reportHref = `/reporte?base=${encodeURIComponent(data.branchSlug)}`;
  const sectionHref = (section: DashboardSection) => section === "destaques"
    ? branchHomeHref
    : data.connectionMode === "live"
      ? `${branchHomeHref}/${section}`
      : `/painel/${section}`;
  const page = sectionCopy[activeSection];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [openedSlideId, setOpenedSlideId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedQuery = normalizeSearch(searchQuery.trim());
  const matches = (...values: Array<string | number>) => !normalizedQuery || normalizeSearch(values.join(" ")).includes(normalizedQuery);

  const slides = data.highlights.filter((item) => matches(item.title, item.description, item.kind));
  const meetings = data.meetings.filter((item) => matches(item.topic, item.date, item.minutes, item.participants));
  const actionPlans = data.actionPlans.filter((item) => matches(item.description, item.owner, item.periodLabel, item.status));
  const members = data.members.filter((item) => matches(item.name, item.representation, item.membershipType, item.jobTitle, item.area, item.biography));
  const unclassifiedMembers = members.filter((member) => !memberGroups.some((group) => group.representation === member.representation && group.membershipType === member.membershipType));
  const activeActionCount = data.actionPlans.filter((plan) => /aberta|acompan|pendente/i.test(plan.status)).length;
  const current = slides.length ? slides[activeIndex % slides.length] : null;
  const openedSlideIndex = openedSlideId ? slides.findIndex((slide) => slide.id === openedSlideId) : -1;
  const openedSlide = openedSlideIndex >= 0 ? slides[openedSlideIndex] : null;
  const latestMeeting = data.meetings[0];
  const ongoingPlans = data.actionPlans.filter((plan) => /aberta|acompan|pendente/i.test(plan.status)).slice(0, 3);

  useEffect(() => {
    if (activeSection !== "destaques" || slides.length < 2 || isPaused) return;
    const timer = window.setTimeout(() => setActiveIndex((index) => (index + 1) % slides.length), 15000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, activeSection, isPaused, slides.length]);

  useEffect(() => {
    if (!openedSlide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenedSlideId(null);
      if (event.key === "ArrowRight" && slides.length > 1) {
        event.preventDefault();
        const nextIndex = (openedSlideIndex + 1) % slides.length;
        setOpenedSlideId(slides[nextIndex].id);
        setActiveIndex(nextIndex);
        setIsPaused(true);
      }
      if (event.key === "ArrowLeft" && slides.length > 1) {
        event.preventDefault();
        const previousIndex = (openedSlideIndex - 1 + slides.length) % slides.length;
        setOpenedSlideId(slides[previousIndex].id);
        setActiveIndex(previousIndex);
        setIsPaused(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openedSlide, openedSlideIndex, slides]);

  function openHighlight(slideId: string, index: number) {
    setActiveIndex(index);
    setIsPaused(true);
    setOpenedSlideId(slideId);
  }

  function moveHighlightViewer(offset: number) {
    if (!slides.length) return;
    const nextIndex = (openedSlideIndex + offset + slides.length) % slides.length;
    setOpenedSlideId(slides[nextIndex].id);
    setActiveIndex(nextIndex);
    setIsPaused(true);
  }
  function formatDays(value: number | null) {
    return value === null ? "—" : value.toLocaleString("pt-BR");
  }

  const highlightViewer = openedSlide && typeof document !== "undefined" ? createPortal(
    <div className="highlight-viewer-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setOpenedSlideId(null); }}>
      <section className="highlight-viewer" role="dialog" aria-modal="true" aria-labelledby="highlight-viewer-title">
        <div className="highlight-viewer-top">
          <span className="eyebrow">Destaque {openedSlideIndex + 1} de {slides.length}</span>
          <button className="highlight-viewer-close" type="button" onClick={() => setOpenedSlideId(null)} aria-label="Fechar destaque">×</button>
        </div>
        <div className={"highlight-viewer-content" + (openedSlide.imageUrl ? " has-image" : " no-image")}>
          {openedSlide.imageUrl ? <div className="highlight-viewer-media"><img src={openedSlide.imageUrl} alt={openedSlide.title} /></div> : <div className="highlight-viewer-banner" aria-hidden="true"><span>✦</span></div>}
          <div className="highlight-viewer-copy">
            <span className="highlight-viewer-kind">{openedSlide.illustrative ? "Inspiração de segurança" : openedSlide.kind === "photo" ? "Ação da CIPA" : "Mensagem da CIPA"}</span>
            <h2 id="highlight-viewer-title">{openedSlide.title}</h2>
            {openedSlide.description ? <p>{openedSlide.description}</p> : <p>Confira este destaque da CIPA da base {data.branchName}.</p>}
            {openedSlide.illustrative && openedSlide.sourceUrl && openedSlide.sourceName ? <a className="highlight-viewer-source" href={openedSlide.sourceUrl} target="_blank" rel="noreferrer">Imagem ilustrativa · {openedSlide.sourceName}</a> : null}
          </div>
        </div>
        {slides.length > 1 ? <div className="highlight-viewer-controls">
          <button className="button" type="button" onClick={() => moveHighlightViewer(-1)} aria-label="Destaque anterior">‹ Anterior</button>
          <span>{openedSlideIndex + 1} / {slides.length}</span>
          <button className="button" type="button" onClick={() => moveHighlightViewer(1)} aria-label="Próximo destaque">Próximo ›</button>
        </div> : null}
      </section>
    </div>,
    document.body,
  ) : null;
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href={branchHomeHref} aria-label={`CIPA ${data.branchName}, início`}>
            <img src="/brand/cipa-bonsucesso-logo.png" alt="" />
            <span className="brand-copy">CIPA · {data.branchName}<small>Segurança em foco</small></span>
          </Link>
          <label className="dashboard-search">
            <span aria-hidden="true">⌕</span>
            <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder={`Pesquisar em ${page.label.toLocaleLowerCase("pt-BR")}`} aria-label={`Pesquisar em ${page.label.toLocaleLowerCase("pt-BR")}`} />
          </label>
          <nav className="header-shortcuts" aria-label="Atalhos rápidos">
            {(Object.keys(sectionCopy) as DashboardSection[]).map((section) => (
              <Link key={section} className={activeSection === section ? "active" : ""} href={sectionHref(section)} aria-label={sectionCopy[section].label} aria-current={activeSection === section ? "page" : undefined}>
                <span aria-hidden="true">{sectionCopy[section].icon}</span>
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link className="header-action report-action" href={reportHref}><span aria-hidden="true">＋</span> Reporte</Link>
            <QrCodeButton href={branchHomeHref} />
            <AccessModeTabs activeMode="visitor" visitorHref={branchHomeHref} />
            <ThemeToggle />
            <span className="header-avatar" aria-label="Base Bonsucesso">CB</span>
          </div>
        </div>
      </header>

      <div className="dashboard-layout">
        <aside className="community-sidebar" aria-label="Navegação da CIPA">
          <div className="sidebar-base-card"><span className="sidebar-base-mark">C</span><div><strong>Base {data.branchName}</strong><small>Comissão da CIPA</small></div></div>
          <div className="sidebar-section-label">MENU PRINCIPAL</div>
          <nav className="sidebar-nav">
            {(Object.keys(sectionCopy) as DashboardSection[]).map((section) => (
              <Link key={section} className={activeSection === section ? "active" : ""} href={sectionHref(section)} aria-current={activeSection === section ? "page" : undefined}>
                <span className="sidebar-nav-icon" aria-hidden="true">{sectionCopy[section].icon}</span><span>{sectionCopy[section].label}</span>
              </Link>
            ))}
          </nav>
          <div className="sidebar-divider" />
          <Link className="sidebar-secondary-link" href="/admin"><span className="sidebar-nav-icon" aria-hidden="true">♙</span> Área dos membros</Link>
          <div className="sidebar-note"><span className="sidebar-note-mark">✓</span><div><strong>Prevenção em conjunto</strong><p>Compartilhe riscos e ajude a melhorar a segurança da base.</p></div></div>
        </aside>

        <main className="page-container dashboard-feed">
          <div className="page-heading page-heading-main">
            <div className="page-heading-copy">
              <div className="eyebrow">CIPA · BASE {data.branchName.toUpperCase()}</div>
              <h1>{page.title}</h1>
              {page.description ? <p>{page.description}</p> : null}
            </div>
            {activeSection !== "creditos" ? <div className="heading-actions">
              {activeSection !== "reunioes" ? <Link className="button" href={sectionHref("reunioes")}>Ver reuniões</Link> : null}
              <Link className="button button-primary" href={reportHref}>Enviar reporte</Link>
            </div> : null}
          </div>

          {activeSection !== "creditos" && data.connectionMode === "demo" ? <p className="status-note">Modo de demonstração: conecte o Supabase para carregar os dados compartilhados da base.</p> : null}

          {activeSection !== "creditos" ? <section className="dashboard-composer" aria-label="Envie uma observação à CIPA">
            <img src="/brand/cipa-bonsucesso-logo.png" alt="" />
            <Link href={reportHref}>Compartilhe uma observação ou sugestão para melhorar a segurança da base…</Link>
            <Link className="composer-report-link" href={reportHref} aria-label="Abrir formulário de reporte">＋</Link>
          </section> : null}

          {activeSection === "creditos" ? <section className="panel credits-panel" aria-labelledby="credits-title">
            <div className="credits-mark" aria-hidden="true">©</div>
            <div className="eyebrow">Transparência e autoria</div>
            <h2 id="credits-title">CIPA Bonsucesso 2026–2027</h2>
            <p className="credits-type">Site de transparência</p>
            <div className="credits-details">
              <div><span>Desenvolvido por</span><strong>Fernando Willians</strong></div>
              <div><span>Editado e atualizado por</span><strong>Cauany Rocha</strong></div>
            </div>
          </section> : null}

          {activeSection === "destaques" ? <>
            <section className="stories-panel" aria-label="Destaques recentes">
              <div className="stories-heading"><h2>Destaques</h2><Link href="/admin">Gerenciar</Link></div>
              <div className="stories-row">
                {slides.map((slide, index) => <button className={"story-card " + (index === activeIndex % slides.length ? "active" : "")} type="button" key={slide.id} aria-label={"Abrir destaque: " + slide.title} onClick={() => openHighlight(slide.id, index)}>
                  {slide.imageUrl ? <img src={slide.imageUrl} alt="" /> : <div className="story-banner-art" aria-hidden="true"><span>✦</span></div>}
                  <span className="story-shade" />
                  <span className="story-avatar" aria-hidden="true">C</span>
                  <strong>{slide.title}</strong>
                  <span className="story-number">{index + 1}</span>
                </button>)}
                {!slides.length && normalizedQuery ? <div className="story-search-empty">Nenhum destaque encontrado.</div> : null}
              </div>
            </section>
            <div className="overview-hero-grid">
            <section className="panel spotlight-panel" aria-label="Destaques em rotação">
              <div className="panel-heading"><div><h2>Em destaque</h2><p>Ações da base e referências visuais de prevenção</p></div></div>
              <div className="feature-shell">
                {current ? <div className={"feature-slide " + (current.imageUrl ? "photo" : "banner")}>
                  {current.imageUrl ? <a className="feature-photo-link" href={current.imageUrl} target="_blank" rel="noreferrer" aria-label={`Abrir foto em tamanho maior: ${current.title}`}><img className="feature-photo" src={current.imageUrl} alt="" /><span className="feature-photo-hint">Ampliar foto ↗</span></a> : null}
                  {current.imageUrl ? <div className="feature-shade" /> : null}
                  <div className="feature-copy">
                    <span>{current.illustrative ? "Inspiração de segurança" : current.kind === "photo" ? "Ação da CIPA" : "Mensagem da CIPA"}</span>
                    <h2>{current.title}</h2><p>{current.description}</p>
                    {current.illustrative && current.sourceUrl && current.sourceName ? <a className="feature-credit" href={current.sourceUrl} target="_blank" rel="noreferrer">Imagem ilustrativa · {current.sourceName}</a> : null}
                  </div>
                </div> : <div className="carousel-empty"><div><strong>{normalizedQuery ? "Nenhum destaque encontrado" : "Nenhum destaque publicado"}</strong><p>{normalizedQuery ? "Tente outro termo de busca." : "Fotos e banners publicados pela CIPA aparecerão aqui."}</p></div></div>}
                {slides.length > 1 ? <button className="carousel-pause" type="button" onClick={() => setIsPaused((paused) => !paused)} aria-pressed={isPaused} aria-label={isPaused ? "Retomar a troca automática dos destaques" : "Pausar a troca automática dos destaques"}>
                  <span aria-hidden="true">{isPaused ? "▶" : "Ⅱ"}</span><span>{isPaused ? "Retomar" : "Pausar"}</span>
                </button> : null}
              </div>
              {slides.length > 1 ? <div className="carousel-controls">
                <div className="carousel-arrows">
                  <button className="carousel-arrow" type="button" aria-label="Destaque anterior" onClick={() => setActiveIndex((activeIndex + slides.length - 1) % slides.length)}>‹</button>
                  <button className="carousel-arrow" type="button" aria-label="Próximo destaque" onClick={() => setActiveIndex((activeIndex + 1) % slides.length)}>›</button>
                </div>
                <div className="carousel-dots">{slides.map((slide, index) => <button key={slide.id} type="button" aria-label={`Exibir destaque ${index + 1}`} className={"carousel-dot " + (index === activeIndex % slides.length ? "active" : "")} onClick={() => setActiveIndex(index)} />)}</div>
              </div> : null}
            </section>
            </div>
          </> : null}

          {activeSection === "visao-geral" ? <section className="summary-grid" aria-label="Resumo da base">
            <Link className="summary-card" href={sectionHref("reunioes")}><span className="summary-icon" aria-hidden="true">◷</span><div><small>{normalizedQuery ? "Reuniões encontradas" : "Reuniões registradas"}</small><strong>{(normalizedQuery ? meetings.length : data.meetings.length).toLocaleString("pt-BR")}</strong><span>Atas e pautas publicadas</span></div></Link>
            <Link className="summary-card" href={sectionHref("planos-de-acao")}><span className="summary-icon" aria-hidden="true">✓</span><div><small>{normalizedQuery ? "Planos encontrados" : "Ações em andamento"}</small><strong>{(normalizedQuery ? actionPlans.length : activeActionCount).toLocaleString("pt-BR")}</strong><span>Planos em aberto ou acompanhamento</span></div></Link>
            <Link className="summary-card" href={sectionHref("membros")}><span className="summary-icon" aria-hidden="true">♙</span><div><small>{normalizedQuery ? "Membros encontrados" : "Membros publicados"}</small><strong>{(normalizedQuery ? members.length : data.members.length).toLocaleString("pt-BR")}</strong><span>Representantes da comissão</span></div></Link>
          </section> : null}

          {activeSection === "reunioes" ? <section className="panel" id="reunioes">
            <div className="panel-heading"><div><h2>Reuniões</h2><p>Atas e pautas publicadas pela comissão.</p></div><span>{meetings.length} registro(s)</span></div>
            {meetings.length ? <div className="public-grid">{meetings.map((meeting) => <article className="public-card" key={meeting.id}>
              <div className="public-card-meta"><span>{new Date(`${meeting.date}T12:00:00`).toLocaleDateString("pt-BR")}</span><span>{meeting.participants > 0 ? `${meeting.participants} participante(s)` : "Participantes não informados"}</span></div>
              <h3>{meeting.topic}</h3>{meeting.minutes ? <div className="meeting-minutes"><strong>Principais assuntos:</strong><div>{meeting.minutes}</div></div> : null}
            </article>)}</div> : <div className="empty-state">{normalizedQuery ? "Nenhuma reunião corresponde à busca." : "As reuniões serão exibidas aqui quando forem cadastradas e publicadas."}</div>}
          </section> : null}

          {activeSection === "planos-de-acao" ? <section className="panel" id="planos-de-acao">
            <div className="panel-heading"><div><h2>Planos de ação</h2><p>Acompanhamento das ações preventivas publicadas.</p></div><span>{actionPlans.length} registro(s)</span></div>
            {actionPlans.length ? <div className="public-grid">{actionPlans.map((plan) => {
              const period = plan.periodLabel || (plan.dueDate ? new Date(`${plan.dueDate}T12:00:00`).toLocaleDateString("pt-BR") : "");
              return <article className="public-card" key={plan.id}><div className="public-card-meta"><span>{plan.status}</span>{period ? <span>Período: {period}</span> : null}</div><h3>{plan.description}</h3>{plan.owner ? <p>Responsável: {plan.owner}</p> : null}</article>;
            })}</div> : <div className="empty-state">{normalizedQuery ? "Nenhum plano corresponde à busca." : "Os planos de ação publicados aparecerão nesta área."}</div>}
          </section> : null}

          {activeSection === "membros" ? <section className="panel" id="membros">
            <div className="panel-heading"><div><h2>Membros da CIPA</h2><p>Conheça os representantes da base.</p></div><span>{members.length} membro(s)</span></div>
            {members.length ? <div className="member-public-groups">{memberGroups.map((group) => {
              const groupMembers = members.filter((member) => member.representation === group.representation && member.membershipType === group.membershipType);
              return groupMembers.length ? <div className="member-public-group" key={group.title}><h3>{group.title}</h3><div className="public-grid">{groupMembers.map((member) => <MemberCard key={member.id} member={member} />)}</div></div> : null;
            })}
            {unclassifiedMembers.length ? <div className="member-public-group"><h3>Outros membros</h3><div className="public-grid">{unclassifiedMembers.map((member) => <MemberCard key={member.id} member={member} />)}</div></div> : null}
            </div> : <div className="empty-state">{normalizedQuery ? "Nenhum membro corresponde à busca." : "Os membros cadastrados e publicados serão exibidos aqui."}</div>}
          </section> : null}
        </main>

        <aside className="community-context" aria-label="Resumo da base">
          <section className="context-card safety-context">
            <div className="context-card-heading"><div><h2>Dias sem acidente</h2><p>Com perda de tempo · {data.branchName}</p></div><span aria-hidden="true">✚</span></div>
            <div className="safety-board" role="group" aria-label="Indicadores de acidentes com perda de tempo">
              <div className="safety-board-header"><img className="safety-board-logo" src="/brand/cipa-bonsucesso-logo.png" alt="" /><span className="safety-board-title">CONTROLE ESTATÍSTICO<br />DE ACIDENTES</span></div>
              <div className="safety-board-body">
                <div className="safety-board-kicker">ESTAMOS TRABALHANDO</div>
                <div className="safety-board-line"><span>HÁ</span><span className="safety-count-box">{formatDays(data.daysWithoutAccident)}</span><span>DIAS SEM ACIDENTES!</span></div>
                <div className="safety-board-line safety-record-line"><span>NOSSO RECORDE É DE</span><span className="safety-count-box">{formatDays(data.recordDays)}</span><span>DIAS.</span></div>
              </div>
              <div className="safety-board-appeal">COLABORE VOCÊ TAMBÉM PARA BATERMOS ESSE RECORDE</div>
              <div className="safety-board-footer">SEGURANÇA NO TRABALHO É VIDA!</div>
            </div>
          </section>

          <section className="context-card">
            <div className="context-card-heading"><div><h2>Atividade recente</h2><p>Última reunião publicada</p></div><Link href={sectionHref("reunioes")} aria-label="Ver reuniões">↗</Link></div>
            {latestMeeting ? <div className="recent-activity"><span className="activity-date">{new Date(`${latestMeeting.date}T12:00:00`).toLocaleDateString("pt-BR")}</span><strong>{latestMeeting.topic}</strong><small>{latestMeeting.participants > 0 ? `${latestMeeting.participants} participantes` : "Participantes não informados"}</small></div> : <p className="context-empty">Nenhuma reunião publicada.</p>}
          </section>

          <section className="context-card">
            <div className="context-card-heading"><div><h2>Acompanhamento</h2><p>{activeActionCount} ação(ões) em andamento</p></div><Link href={sectionHref("planos-de-acao")} aria-label="Ver planos de ação">↗</Link></div>
            {ongoingPlans.length ? <ul className="context-plan-list">{ongoingPlans.map((plan) => <li key={plan.id}><span className="context-plan-dot" aria-hidden="true" /><span>{plan.description}</span></li>)}</ul> : <p className="context-empty">Nenhuma ação em andamento.</p>}
          </section>
        </aside>
      </div>

      <footer className="site-footer">Informações públicas da CIPA · {data.branchName}</footer>
      <Link className="report-floating-button" href={reportHref} aria-label="Reportes e sugestões" title="Reportes e sugestões">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.4 2.4 20h19.2L12 3.4Z" /><path d="M12 9v4.5M12 17h.01" /></svg>
      </Link>
      {highlightViewer}
    </>
  );
}

