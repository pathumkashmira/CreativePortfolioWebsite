import { useReducedMotion } from "./Motion";
import { Fragment, useEffect, useRef, useState } from "react";
import { useInView } from "./Fx";

/** Types words one letter at a time, pauses, deletes, then moves on */
export function Typewriter({ words, className = "" }: { words: string[]; className?: string }) {
  const reduced = useReducedMotion();
  const [text, setText] = useState("");
  const state = useRef({ w: 0, i: 0, del: false });
  const list = words.filter(Boolean);
  useEffect(() => {
    if (!list.length) return;
    if (reduced) { setText(list[0]); return; }
    state.current = { w: 0, i: 0, del: false };
    let t: number;
    const tick = () => {
      const st = state.current;
      const word = list[st.w % list.length];
      if (!st.del) {
        st.i++;
        setText(word.slice(0, st.i));
        if (st.i === word.length) { st.del = true; t = window.setTimeout(tick, 1600); return; }
        t = window.setTimeout(tick, 70 + Math.random() * 60);
      } else {
        st.i--;
        setText(word.slice(0, st.i));
        if (st.i === 0) { st.del = false; st.w++; t = window.setTimeout(tick, 350); return; }
        t = window.setTimeout(tick, 35);
      }
    };
    t = window.setTimeout(tick, 900);
    return () => clearTimeout(t);
  }, [list.join("|"), reduced]);
  return (
    <span className={className}>
      {reduced ? list[0] : text}
      {!reduced && <span aria-hidden="true" className="caret" />}
    </span>
  );
}

const GLYPHS = "!<>-_\\/[]{}=+*^?#%&$01";

/** Decodes text from random glyphs once it scrolls into view (or on hover) */
export function Scramble({ text, className = "", hover = false }: { text: string; className?: string; hover?: boolean }) {
  const reduced = useReducedMotion();
  const [ref, seen] = useInView<HTMLSpanElement>();
  const [out, setOut] = useState(text);
  const raf = useRef(0);
  const run = () => {
    if (reduced) { setOut(text); return; }
    cancelAnimationFrame(raf.current);
    const start = performance.now();
    const dur = 700 + text.length * 22;
    const step = (now: number) => {
      const p = Math.min((now - start) / dur, 1);
      const settled = Math.floor(p * text.length);
      setOut(text.split("").map((ch, i) => (ch === " " || i < settled ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => { if (seen && !reduced) run(); return () => cancelAnimationFrame(raf.current); }, [seen, text, reduced]);
  useEffect(() => { if (!seen && !reduced) setOut(text.replace(/\S/g, " ")); }, [seen, text, reduced]);
  return (
    <span aria-label={text} className={className} onPointerEnter={hover ? run : undefined} ref={ref}>
      <span aria-hidden="true">{reduced ? text : out}</span>
    </span>
  );
}

/** Headline whose words rise out of a mask, with the accent part styled */
export function SplitTitle({ title, accent, className = "", id }: { title: string; accent?: string; className?: string; id?: string }) {
  const [ref, seen] = useInView<HTMLHeadingElement>();
  const words = (str: string, accentWords: boolean, offset: number) =>
    str.split(/\s+/).filter(Boolean).map((w, i) => (
      <Fragment key={`${accentWords}-${i}`}>
        <span className="split-mask">
          <span
            className={`split-word ${seen ? "in" : ""} ${accentWords ? "text-acid accent-word" : ""}`}
            style={{ transitionDelay: `${(offset + i) * 70}ms` }}
          >
            {w}
          </span>
        </span>
        {" "}
      </Fragment>
    ));
  const nTitle = title.split(/\s+/).filter(Boolean).length;
  return (
    <h2 className={className} id={id} ref={ref}>
      {words(title, false, 0)}
      {accent && words(accent, true, nTitle)}
    </h2>
  );
}
