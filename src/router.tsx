import { resolveRoute } from "./legacyRoutes";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

/* ---------------- tiny router ---------------- */
export const navigate = (to: string) => {
  history.pushState({}, "", to);
  window.dispatchEvent(new Event("pk-nav"));
  window.scrollTo(0, 0);
};
function currentRoute() {
  const redirect = resolveRoute(location);
  return redirect ? redirect.split("#")[0] : location.pathname + location.search;
}

export function usePath() {
  const [p, setP] = useState(currentRoute);
  useEffect(() => {
    const sync = () => {
      const redirect = resolveRoute(location);
      if (redirect) history.replaceState(history.state, "", redirect);
      setP(currentRoute());
    };
    sync();
    const events = ["popstate", "hashchange", "pk-nav"];
    events.forEach(event => window.addEventListener(event, sync));
    return () => events.forEach(event => window.removeEventListener(event, sync));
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
