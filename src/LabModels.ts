import type { Content, LabModel } from "./content";

const files = import.meta.glob<string>("./assets/models/**/*.glb", { eager: true, query: "?url", import: "default" });
const posters = import.meta.glob<string>("./assets/model-previews/**/*.{webp,png,jpg,jpeg}", { eager: true, query: "?url", import: "default" });
// Optional per-file overrides for local bundled models; use the path relative to assets/models.
const bundledFeatureOverrides: Record<string, Pick<LabModel, "disableMaterials" | "disableParts" | "assetType" | "disableHero">> = {
  // "example.glb": { disableMaterials: true, disableParts: true },
};
const bundledModels: LabModel[] = Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).map(([path, url]) => {
  const stem = path.replace("./assets/models/", "").replace(/\.glb$/i, "");
  const poster = Object.entries(posters).find(([p]) => p.replace("./assets/model-previews/", "").replace(/\.(webp|png|jpg|jpeg)$/i, "") === stem)?.[1] ?? "";
  return {
    id: `bundled:${path}`, url, poster, visible: true,
    ...bundledFeatureOverrides[path.replace("./assets/models/", "")],
    name: path.split("/").pop()!.replace(/\.glb$/i, "").replace(/[-_]+/g, " ").replace(/^cam$/i, "Camera").replace(/\b\w/g, c => c.toUpperCase()),
    category: "3D model", description: "Inspect the geometry, materials and surface structure in real time.",
  };
});
function validModelUrl(value: string) {
  try {
    if (!/^https?:\/\//i.test(value) && !/^\/(?!\/)/.test(value)) return false;
    const parsed = new URL(value, "https://local.invalid");
    return /^https?:$/.test(parsed.protocol) && /\.glb$/i.test(parsed.pathname);
  } catch { return false; }
}
export function getLabModels(content: Pick<Content, "labModels" | "labIncludeBundled">): LabModel[] {
  const custom = (content.labModels ?? []).filter(m => m.visible && m.name.trim() && validModelUrl(m.url.trim())).map((m, i) => ({ ...m, id: `custom:${m.id || i}`, url: m.url.trim() }));
  return [...custom, ...(content.labIncludeBundled !== false ? bundledModels : [])];
}
