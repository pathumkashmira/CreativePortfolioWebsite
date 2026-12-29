import { useEffect } from "react";
import { robotsPolicy, setCanonical } from "./seoPolicy";

export function useCreativeMeta(title: string, lang = "en") {
  useEffect(() => {
    const old = document.title,
      oldLang = document.documentElement.lang;
    document.title = `${title} · pethum.dev`;
    document.documentElement.lang = lang;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previous = meta?.content;
    if (meta) meta.content = robotsPolicy(true);
    setCanonical("");
    return () => {
      document.title = old;
      document.documentElement.lang = oldLang;
      if (meta) meta.content = previous ?? robotsPolicy();
    };
  }, [title, lang]);
}
