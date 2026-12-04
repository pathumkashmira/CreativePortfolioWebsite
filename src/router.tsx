import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

/* ---------------- tiny router ---------------- */
export const navigate = (to: string) => {
  history.pushState({}, "", to);
  window.dispatchEvent(new Event("pk-nav"));
  window.scrollTo(0, 0);
};
export function usePath() {
  const [p, setP] = useState(location.pathname + location.search);
  useEffect(() => {
    const f = () => setP(location.pathname + location.search);
    window.addEventListener("popstate", f);
    window.addEventListener("pk-nav", f);
    return () => { window.removeEventListener("popstate", f); window.removeEventListener("pk-nav", f); };
  }, []);
  return p;
}
export function Link({ to, children, className, ...rest }: { to: string; children: ReactNode; className?: string; "aria-label"?: string }) {
  const click = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(to);
  };
  return <a className={className} href={to} onClick={click} {...rest}>{children}</a>;
}
