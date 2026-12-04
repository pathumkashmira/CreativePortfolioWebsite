import { Fragment, type ReactNode } from "react";
import { embedUrl } from "./Video";
import { slugify } from "./posts";

/* Small, safe Markdown renderer (no HTML injection). Supports headings, lists,
   quotes, code, tables, images, links, bold/italic, hr and YouTube/Vimeo embeds. */

function inline(text: string, key = ""): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[2] !== undefined) out.push(<img alt={m[2]} className="my-6 w-full rounded-xl" key={k} loading="lazy" src={m[3]} title={m[4]} />);
    else if (m[5]) {
      const href = /^(https?:|mailto:|\/|#)/.test(m[6]) ? m[6] : "#";
      const ext = /^https?:/.test(href);
      out.push(<a className="text-acid underline underline-offset-4 hover:text-white" href={href} key={k} {...(ext ? { rel: "noopener noreferrer", target: "_blank" } : {})}>{m[5]}</a>);
    } else if (m[7]) out.push(<strong key={k}>{m[7]}</strong>);
    else if (m[8]) out.push(<em key={k}>{m[8]}</em>);
    else if (m[9]) out.push(<code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.9em]" key={k}>{m[9]}</code>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export type Heading = { level: number; text: string; id: string };
export const headingsOf = (md: string): Heading[] =>
  [...md.matchAll(/^(#{2,3})\s+(.+)$/gm)].map((m) => ({ level: m[1].length, text: m[2].trim(), id: slugify(m[2]) }));

export default function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0, k = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const key = `b${k++}`;
    let m: RegExpMatchArray | null;

    if (line.startsWith("```")) {
      const buf: string[] = []; i++;
      while (i < lines.length && !lines[i].startsWith("```")) buf.push(lines[i++]);
      i++;
      blocks.push(<pre className="my-6 overflow-x-auto rounded-xl border border-white/10 bg-black p-5 font-mono text-sm" key={key}><code>{buf.join("\n")}</code></pre>);
    } else if ((m = line.match(/^(#{1,4})\s+(.+)$/))) {
      const lvl = m[1].length, id = slugify(m[2]);
      const cls = lvl === 1 ? "mt-12 text-4xl" : lvl === 2 ? "mt-14 text-3xl md:text-4xl" : "mt-10 text-2xl";
      const Tag = (lvl === 1 ? "h2" : `h${lvl}`) as "h2" | "h3" | "h4";
      blocks.push(<Tag className={`scroll-mt-28 font-semibold tracking-tight ${cls}`} id={id} key={key}>{inline(m[2], key)}</Tag>);
      i++;
    } else if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(<hr className="my-10 border-white/15" key={key} />); i++;
    } else if (line.startsWith(">")) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) buf.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(<blockquote className="my-8 border-l-4 border-acid pl-6 text-xl italic text-white/80" key={key}>{inline(buf.join(" "), key)}</blockquote>);
    } else if (/^\s*[-*]\s+/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*[-*]\s+/, ""));
      blocks.push(<ul className="my-6 grid list-disc gap-2 pl-6 marker:text-acid" key={key}>{buf.map((t, j) => <li key={j}>{inline(t, `${key}${j}`)}</li>)}</ul>);
    } else if (/^\s*\d+\.\s+/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*\d+\.\s+/, ""));
      blocks.push(<ol className="my-6 grid list-decimal gap-2 pl-6 marker:text-acid" key={key}>{buf.map((t, j) => <li key={j}>{inline(t, `${key}${j}`)}</li>)}</ol>);
    } else if (line.includes("|") && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1] ?? "")) {
      const row = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = row(line); i += 2;
      const body: string[][] = [];
      while (i < lines.length && lines[i].includes("|")) body.push(row(lines[i++]));
      blocks.push(
        <div className="my-8 overflow-x-auto" key={key}>
          <table className="w-full border-collapse text-left text-sm">
            <thead><tr>{head.map((h, j) => <th className="border-b border-white/25 p-3 font-semibold" key={j}>{inline(h)}</th>)}</tr></thead>
            <tbody>{body.map((r, j) => <tr key={j}>{r.map((c, x) => <td className="border-b border-white/10 p-3 text-white/70" key={x}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (/^https?:\/\/\S+$/.test(line.trim()) && embedUrl(line.trim())) {
      const src = embedUrl(line.trim())!.replace("autoplay=1", "autoplay=0");
      blocks.push(<div className="my-8 aspect-video overflow-hidden rounded-xl border border-white/10" key={key}><iframe allowFullScreen className="h-full w-full" loading="lazy" src={src} title="Embedded video" /></div>);
      i++;
    } else {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])) buf.push(lines[i++]);
      blocks.push(<p className="my-5 text-lg leading-[1.8] text-white/75" key={key}>{inline(buf.join(" "), key)}</p>);
    }
  }
  return <>{blocks.map((b, j) => <Fragment key={j}>{b}</Fragment>)}</>;
}
