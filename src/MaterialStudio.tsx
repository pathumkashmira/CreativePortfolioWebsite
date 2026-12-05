import type { MaterialChoice, MaterialSettings } from "./LabModes";
import { materialPresets, defaultMaterialSettings } from "./LabModes";

export default function MaterialStudio({ materials, settings, onChange, enabled }: { materials: MaterialChoice[]; settings: MaterialSettings; onChange: (value: MaterialSettings) => void; enabled: boolean }) {
  const field = "min-h-11 w-full rounded-lg border border-white/15 bg-ink px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-acid";
  const button = "min-h-11 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium hover:border-acid hover:text-acid focus-visible:outline-2 focus-visible:outline-acid";
  const patch = (value: Partial<MaterialSettings>) => onChange({ ...settings, ...value });
  return <section className="rounded-xl border border-white/10 bg-ink/70 p-4 sm:p-5" aria-label="Material studio">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="font-mono text-[10px] uppercase tracking-widest text-acid">Material studio / 01</p><h4 className="mt-1 text-lg font-semibold">Customize the finish</h4></div>
      <button type="button" className={button} onClick={() => onChange({ ...defaultMaterialSettings })} disabled={!enabled || !materials.length}>Restore original</button>
    </div>
    <p className="mt-2 text-xs leading-relaxed text-white/60">Preview colour, metalness and roughness without changing the original asset. Textures and other material properties are retained.</p>
    {!materials.length ? <p className="mt-4 text-sm text-white/60">No editable PBR materials available yet.</p> : <>
      {!enabled && <p className="mt-3 text-xs text-acid" role="status">Switch to Solid mode to edit and preview materials.</p>}
      <fieldset disabled={!enabled} className="mt-4 grid gap-4 disabled:opacity-50">
        <label className="grid gap-2 text-xs text-white/75">Material target
          <select className={field} value={settings.target} onChange={e => patch({ target: e.target.value })}>
            <option value="all">All editable materials ({materials.length})</option>
            {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2" aria-label="Finish presets">{materialPresets.map(p => <button key={p.name} type="button" className={button} onClick={() => patch(p.settings)}>{p.name}</button>)}</div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2">
            <label className="flex min-h-8 items-center gap-2 text-xs text-white/75"><input type="checkbox" checked={settings.color !== null} onChange={e => patch({ color: e.target.checked ? "#ffffff" : null })} />Override base colour</label>
            <div className="flex items-center gap-2"><input aria-label="Base colour" type="color" className="h-11 w-14 rounded-lg border border-white/15 bg-ink p-1 disabled:opacity-40" disabled={settings.color === null} value={settings.color ?? "#ffffff"} onChange={e => patch({ color: e.target.value })}/><span className="font-mono text-xs text-white/65">{settings.color ?? "Original"}</span></div>
          </div>
          {([['metalness', 'Metalness', 0], ['roughness', 'Roughness', .5]] as const).map(([key, label, initial]) => <div key={key} className="grid gap-2">
            <label className="flex min-h-8 items-center gap-2 text-xs text-white/75"><input type="checkbox" checked={settings[key] !== null} onChange={e => patch({ [key]: e.target.checked ? initial : null })} />Override {label.toLowerCase()}</label>
            <label className="flex min-h-11 items-center gap-2"><input aria-label={label} type="range" className="min-w-0 flex-1 accent-[var(--color-acid)]" min="0" max="1" step="0.05" disabled={settings[key] === null} value={settings[key] ?? initial} onChange={e => patch({ [key]: Number(e.target.value) })}/><span className="w-12 text-right text-xs tabular-nums text-white/65">{settings[key]?.toFixed(2) ?? "Original"}</span></label>
          </div>)}
        </div>
      </fieldset>
      <p className="mt-3 text-[11px] leading-relaxed text-white/50">Overrides apply to the selected target only; changing target restores the previous target. Existing texture maps can affect the result. Unsupported materials are unchanged.</p>
    </>}
  </section>;
}
