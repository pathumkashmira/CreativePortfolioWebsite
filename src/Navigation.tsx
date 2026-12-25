import Arrow from "./Arrow";
import { useEffect, useState, useRef } from "react";
export default function Navigation({ onSearch }: { onSearch: () => void }) {
  const [open, set] = useState(false),
    trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        set(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  return (
    <header
      className="af-nav"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false);
      }}
    >
      <a href="/" aria-label="Pethum Kashmira home" className="af-mark">
        PK<span>✳</span>
      </a>
      <button
        ref={trigger}
        className="af-menu"
        aria-expanded={open}
        aria-controls="links"
        onClick={() => set(!open)}
      >
        {open ? "Close ×" : "Menu +"}
      </button>
      <nav id="links" data-open={open} aria-label="Main">
        {["Work", "About", "Blog"].map((label) => (
          <a
            key={label}
            href={"/" + label.toLowerCase()}
            aria-current={
              location.pathname.split("/")[1] === label.toLowerCase() ? "page" : undefined
            }
          >
            {label}
          </a>
        ))}
      </nav>
      <button
        aria-label="Search portfolio"
        onClick={() => {
          set(false);
          onSearch();
        }}
      >
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          stroke="currentColor"
          fill="none"
          strokeWidth="2"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
      </button>
      <a className="af-reach" href="/contact">
        Get in touch <Arrow />
      </a>
    </header>
  );
}
