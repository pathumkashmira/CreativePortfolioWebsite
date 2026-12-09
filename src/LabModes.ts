export const modes = ["Solid", "Clay", "Wireframe", "Feature edges", "Particles"] as const;
export type Mode = (typeof modes)[number];
export const cameraViews = ["Perspective", "Front", "Side", "Top"] as const;
export type CameraView = (typeof cameraViews)[number];
export type LabStats = { meshes: number; vertices: number; triangles: number; materials: number };
export type ViewerSettings = { rotating: boolean; exposure: number; grid: boolean };
export const defaultViewerSettings: ViewerSettings = { rotating: false, exposure: 1, grid: false };
export type LabPart = { id: string; name: string; triangles: number; explodable?: boolean };
export type ViewerActions = { explode: (amount: number) => void; selectPart: (id: string) => void; isolatePart: (id: string) => void; focusPart: (id: string) => void; mode: (mode: Mode) => void; reset: () => void; zoom: (factor: number) => void; orbit: (direction: number) => void; view: (view: CameraView) => void; settings: (settings: ViewerSettings) => void };

export type MaterialChoice = { id: string; name: string };
export type MaterialSettings = { target: string; color: string | null; metalness: number | null; roughness: number | null };
export const defaultMaterialSettings: MaterialSettings = { target: "all", color: null, metalness: null, roughness: null };
export const materialPresets: { name: string; settings: Omit<MaterialSettings, "target"> }[] = [
  { name: "Chrome", settings: { color: "#d6dce2", metalness: 1, roughness: .12 } },
  { name: "Matte", settings: { color: null, metalness: 0, roughness: .9 } },
  { name: "Glossy", settings: { color: null, metalness: 0, roughness: .15 } },
  { name: "Gold-inspired", settings: { color: "#d9ab52", metalness: 1, roughness: .26 } },
];
export function appliesMaterialOverride(settings: MaterialSettings, id: string) {
  return (settings.target === "all" || settings.target === id) && (settings.color !== null || settings.metalness !== null || settings.roughness !== null);
}
