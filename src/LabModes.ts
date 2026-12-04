export const modes = ["Solid", "Clay", "Wireframe", "Particles"] as const;
export type Mode = (typeof modes)[number];
export const cameraViews = ["Perspective", "Front", "Side", "Top"] as const;
export type CameraView = (typeof cameraViews)[number];
export type LabStats = { meshes: number; vertices: number; triangles: number; materials: number };
export type ViewerSettings = { rotating: boolean; exposure: number; grid: boolean };
export const defaultViewerSettings: ViewerSettings = { rotating: false, exposure: 1, grid: false };
export type ViewerActions = { mode: (mode: Mode) => void; reset: () => void; zoom: (factor: number) => void; orbit: (direction: number) => void; view: (view: CameraView) => void; settings: (settings: ViewerSettings) => void };
