import { useEffect, useRef, useState } from "react";
import { publicHref, activePage } from "./publicNavigation";
import { useContent } from "./content";
import { NAV_GROUPS, NAV_TARGETS, visibleNavigation, type NavGroup, type NavLink } from "./navConfig";

function useActiveSection(available: string[], home: boolean) {
  const [active, setActive] = useState("top");
  const key = available.join("|");
  useEffect(() => {
    if (!home) return;
    const ids = ["top", ...NAV_TARGETS.filter((t) => key.split("|").includes(t.target)).map((t) => t.anchor), "contact"];
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = "top", best = -Infinity;
      const line = Math.min(140, window.innerHeight * 0.25);
      for (const id of ids) {
        const node = document.getElementById(id);
        if (!node || node.getClientRects().length === 0) continue;
        const top = node.getBoundingClientRect().top;
        if (top <= line && top >= best) { best = top; current = id; }
      }
      const scroller = document.scrollingElement;
      if (scroller && scroller.scrollHeight > window.innerHeight + 5 && scroller.scrollHeight - scroller.scrollTop - window.innerHeight < 8) current = "contact";
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (observer) observer.observe(document.body);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); window.removeEventListener("hashchange", schedule); };
  }, [key, home]);
  return active;
}

const focusStyle = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acid";
export default function Navigation({ available, onSearch, home = true }: { available: string[]; onSearch: () => void; home?: boolean }) {
  const c = useContent();
  const primary = ["featured","work-index","archive","films","about","about-page","clients","capabilities","pricing","testimonials"];
  const links = visibleNavigation(c.navigation, available).filter(l=>primary.includes(l.target));
  const groups = NAV_GROUPS.map((name) => ({ name, links: links.filter((l) => l.group === name) })).filter((g) => g.links.length);
  const active = useActiveSection(available, home);
  const currentLink = (link: NavLink) => link.href.startsWith("#") ? home && active === link.anchor : activePage(link.href, location.pathname);
  const [open, setOpen] = useState<NavGroup | null>(null);
  const [mobile, setMobile] = useState(false);
  const root = useRef<HTMLElement>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  const triggers = useRef<Partial<Record<NavGroup, HTMLButtonElement | null>>>({});
  const close = () => { setOpen(null); setMobile(false); };

  useEffect(() => {
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) { setOpen(null); setMobile(false); } };
    const breakpoint = window.matchMedia("(min-width: 1280px)");
    const change = () => { setOpen(null); setMobile(false); };
    document.addEventListener("pointerdown", outside);
    breakpoint.addEventListener("change", change);
    window.addEventListener("hashchange", change);
    return () => { document.removeEventListener("pointerdown", outside); breakpoint.removeEventListener("change", change); window.removeEventListener("hashchange", change); };
  }, []);

  const linkRow = (link: NavLink) => {
    const current = currentLink(link);
    return <a key={link.target} aria-current={current ? (link.href.startsWith("#") ? "location" : "page") : undefined} className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm transition ${focusStyle} ${current ? "bg-acid/10 text-acid" : "text-white/75 hover:bg-white/[0.07] hover:text-acid"}`} href={publicHref(link.href, home)} onClick={close}><span className="min-w-0 break-words">{link.label}</span><span aria-hidden="true" className="shrink-0 text-xs opacity-60">{link.href.startsWith("#") ? "↓" : "↗"}</span></a>;
  };

  return (
    <nav aria-label="Main navigation" ref={root} className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-ink/90 backdrop-blur-xl" onKeyDown={(event) => {
      if (event.key !== "Escape" || (!open && !mobile)) return;
      event.preventDefault();
      if (mobile) mobileToggle.current?.focus(); else if (open) triggers.current[open]?.focus();
      close();
    }} onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) close(); }}>
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 md:px-10">
        <a aria-label="Home" className={`flex shrink-0 items-center gap-2.5 rounded-md text-sm font-semibold ${focusStyle}`} href={home ? "#top" : "/"} onClick={close}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-acid text-xs font-bold text-black">{(c.hero.first[0] ?? "P") + (c.hero.last[0] ?? "K")}</span>
          <span className="hidden whitespace-nowrap text-xs min-[390px]:inline sm:text-sm">pethum<span className="text-acid">.dev</span></span>
        </a>
        <div className="hidden items-center gap-1 xl:flex">
          {groups.map(({ name, links: groupLinks }) => {
            const expanded = open === name;
            const current = groupLinks.some(currentLink);
            return <div className="relative" key={name}>
              <button ref={(el) => { triggers.current[name] = el; }} aria-expanded={expanded} aria-controls={`nav-group-${name}`} className={`flex min-h-11 items-center gap-2 rounded-full px-4 font-mono text-[11px] uppercase tracking-widest transition ${focusStyle} ${expanded || current ? "bg-white/[0.06] text-acid" : "text-white/70 hover:text-acid"}`} onClick={() => setOpen(expanded ? null : name)} type="button">
                {name}{current && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-acid"/>}<span aria-hidden="true" className={`text-[10px] transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}>▾</span>
              </button>
              <div id={`nav-group-${name}`} hidden={!expanded} className="absolute left-1/2 top-full w-[min(32rem,80vw)] -translate-x-1/2 pt-3">
                <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-white/15 bg-ink p-2 shadow-2xl shadow-black/50">
                  <p className="px-3 pb-2 pt-2 font-mono text-[10px] uppercase tracking-widest text-white/45">{name}</p>
                  <div className={groupLinks.length > 5 ? "grid grid-cols-2 gap-1" : "grid gap-1"}>{groupLinks.map(linkRow)}</div>
                </div>
              </div>
            </div>;
          })}
        </div>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button type="button" aria-label="Search portfolio (Control or Command K)" title="Search portfolio (Ctrl / Cmd + K)" onClick={() => { close(); onSearch(); }} className={`flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border border-white/20 px-2.5 text-white/75 hover:border-acid hover:text-acid sm:px-3 ${focusStyle}`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span className="hidden font-mono text-[10px] xl:inline">Ctrl / ⌘ K</span>
          </button>
          <a aria-current={home && active === "contact" ? "location" : undefined} className={`max-w-[96px] truncate rounded-full px-3 py-2.5 sm:max-w-40 sm:px-4 font-mono text-[10px] font-semibold uppercase tracking-wide transition sm:text-[11px] ${focusStyle} ${home && active === "contact" ? "bg-acid text-black" : "bg-white text-black hover:bg-acid"}`} href={publicHref("#contact", home)} onClick={close}>{c.navigation.cta} ↗</a>
          <button ref={mobileToggle} aria-expanded={mobile} aria-controls="nav-mobile-panel" aria-label={mobile ? "Close navigation" : "Open navigation"} className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20 text-lg transition hover:border-acid hover:text-acid xl:hidden ${focusStyle}`} type="button" onClick={() => { setMobile(!mobile); setOpen(null); }}>
            {mobile ? "×" : <span aria-hidden="true" className="grid gap-1.5"><span className="h-px w-5 bg-current"/><span className="h-px w-5 bg-current"/></span>}
          </button>
        </div>
      </div>
      <div id="nav-mobile-panel" hidden={!mobile} className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-white/10 bg-ink px-5 py-5 xl:hidden">
        <div className="mx-auto grid max-w-2xl gap-5 sm:grid-cols-2">
          {groups.map(({ name, links: groupLinks }) => <div key={name}><p className="mb-2 border-b border-white/10 px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-acid">{name}</p>{groupLinks.map(linkRow)}</div>)}
          <a href={publicHref("#contact", home)} onClick={close} className={`rounded-full bg-acid px-5 py-3 text-center text-sm font-semibold text-black sm:col-span-2 ${focusStyle}`}>{c.navigation.cta} ↗</a>
        </div>
      </div>
    </nav>
  );
}
