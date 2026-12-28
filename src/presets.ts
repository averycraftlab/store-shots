import type { StoreTargetId, StoreTargetSpec } from "./types.js";

export const STORE_TARGETS: Record<StoreTargetId, StoreTargetSpec> = {
  "app-store-6.9": {
    id: "app-store-6.9",
    name: 'App Store iPhone 6.9"',
    store: "app-store",
    width: 1320,
    height: 2868,
    device: "iphone-16-pro",
    captureViewport: {
      width: 440,
      height: 956,
      deviceScaleFactor: 3
    },
    safeArea: {
      top: 120,
      bottom: 96,
      left: 88,
      right: 88
    },
    hasDynamicIsland: true
  },
  "app-store-6.5": {
    id: "app-store-6.5",
    name: 'App Store iPhone 6.5"',
    store: "app-store",
    width: 1284,
    height: 2778,
    device: "iphone-16-pro",
    captureViewport: {
      width: 428,
      height: 926,
      deviceScaleFactor: 3
    },
    safeArea: {
      top: 112,
      bottom: 92,
      left: 84,
      right: 84
    },
    hasDynamicIsland: true
  },
  "ipad-pro-13": {
    id: "ipad-pro-13",
    name: 'App Store iPad Pro 13"',
    store: "app-store",
    width: 2064,
    height: 2752,
    device: "ipad-pro-13",
    captureViewport: {
      width: 1032,
      height: 1376,
      deviceScaleFactor: 2
    },
    safeArea: {
      top: 116,
      bottom: 96,
      left: 112,
      right: 112
    },
    hasDynamicIsland: false
  },
  "google-play-phone": {
    id: "google-play-phone",
    name: "Google Play Phone",
    store: "google-play",
    width: 1080,
    height: 1920,
    device: "pixel-9-pro",
    captureViewport: {
      width: 412,
      height: 915,
      deviceScaleFactor: 3
    },
    safeArea: {
      top: 84,
      bottom: 72,
      left: 72,
      right: 72
    },
    hasDynamicIsland: false
  }
};

export function getStoreTarget(id: StoreTargetId): StoreTargetSpec {
  const spec = STORE_TARGETS[id];
  if (!spec) {
    throw new Error(`Unknown store target: ${id}. Available: ${Object.keys(STORE_TARGETS).join(", ")}`);
  }
  return spec;
}

export const ALL_STORE_TARGETS = Object.keys(STORE_TARGETS) as StoreTargetId[];
