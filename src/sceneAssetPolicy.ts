export const assetTypes = ["auto", "model", "scene", "character", "configurator"] as const;
export type AssetType = typeof assetTypes[number];
export function normalizeAssetType(value: unknown): AssetType {
  return assetTypes.includes(value as AssetType) ? value as AssetType : "auto";
}
export function heroAssetAllowed(asset: { assetType?: AssetType; disableHero?: boolean }) {
  return !asset.disableHero && asset.assetType !== "scene" && asset.assetType !== "character";
}
export function safeTimelineTime(time: number, duration: number, loop: boolean) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(time)) return 0;
  return loop ? ((time % duration) + duration) % duration : Math.max(0, Math.min(duration, time));
}
