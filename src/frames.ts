import type { DeviceFrameId } from "./types.js";
import type { ThemeSpec } from "./themes.js";

export interface FrameRenderOptions {
  device: DeviceFrameId;
  finish: ThemeSpec["frameFinish"];
  screenSrc: string;
  screenAlt: string;
  widthPx: number;
  heightPx: number;
}

export function renderDeviceFrameHtml(opts: FrameRenderOptions): string {
  const finishClass = `frame-finish-${opts.finish}`;

  if (opts.device === "ipad-pro-13") {
    return `
    <div class="device-frame device-ipad ${finishClass}" data-qa-device="ipad-pro-13" style="width: ${opts.widthPx}px;">
      <div class="device-bezel-inner">
        <div class="device-camera-ipad"></div>
        <div class="device-screen" data-qa-screen="true">
          <img src="${opts.screenSrc}" alt="${escapeAttr(opts.screenAlt)}" class="screen-img" />
        </div>
      </div>
    </div>`;
  }

  if (opts.device === "pixel-9-pro") {
    return `
    <div class="device-frame device-pixel ${finishClass}" data-qa-device="pixel-9-pro" style="width: ${opts.widthPx}px;">
      <div class="device-btn-right device-btn-power"></div>
      <div class="device-btn-right device-btn-vol"></div>
      <div class="device-bezel-inner">
        <div class="device-punchhole" data-qa-cutout="punchhole"></div>
        <div class="device-screen" data-qa-screen="true">
          <img src="${opts.screenSrc}" alt="${escapeAttr(opts.screenAlt)}" class="screen-img" />
        </div>
      </div>
    </div>`;
  }

  // Default: iPhone 16 Pro Titanium with Dynamic Island
  return `
  <div class="device-frame device-iphone ${finishClass}" data-qa-device="iphone-16-pro" style="width: ${opts.widthPx}px;">
    <div class="device-btn-left device-btn-action"></div>
    <div class="device-btn-left device-btn-vol-up"></div>
    <div class="device-btn-left device-btn-vol-down"></div>
    <div class="device-btn-right device-btn-side"></div>
    <div class="device-bezel-inner">
      <div class="dynamic-island" data-qa-dynamic-island="true">
        <div class="dynamic-island-lens"></div>
      </div>
      <div class="device-screen" data-qa-screen="true">
        <img src="${opts.screenSrc}" alt="${escapeAttr(opts.screenAlt)}" class="screen-img" />
      </div>
      <div class="home-indicator"></div>
    </div>
  </div>`;
}

export function getDeviceFrameCss(): string {
  return `
.device-frame {
  position: relative;
  box-sizing: border-box;
  flex: none;
  flex-shrink: 0;
  align-self: center;
  height: auto;
  transition: transform 0.3s ease;
}

.device-iphone {
  aspect-ratio: 776 / 1630;
  border-radius: 132px;
  padding: 3.2%;
  box-shadow:
    0 60px 120px -24px rgba(2, 6, 23, 0.42),
    0 24px 48px -12px rgba(2, 6, 23, 0.28),
    inset 0 2px 3px rgba(255, 255, 255, 0.36),
    inset 0 -2px 4px rgba(0, 0, 0, 0.45);
}

.device-pixel {
  aspect-ratio: 720 / 1528;
  border-radius: 92px;
  padding: 3.2%;
  box-shadow:
    0 52px 104px -20px rgba(2, 6, 23, 0.38),
    0 20px 40px -10px rgba(2, 6, 23, 0.24),
    inset 0 2px 3px rgba(255, 255, 255, 0.28);
}

.device-ipad {
  aspect-ratio: 2155 / 2816;
  border-radius: 68px;
  padding: 2.4%;
  box-shadow:
    0 64px 128px -24px rgba(2, 6, 23, 0.38),
    inset 0 2px 3px rgba(255, 255, 255, 0.32);
}

.frame-finish-titanium-dark {
  background: linear-gradient(145deg, #3A3D45 0%, #1C1E24 38%, #101216 70%, #2C2F37 100%);
  border: 3px solid rgba(255, 255, 255, 0.16);
}

.frame-finish-titanium-natural {
  background: linear-gradient(145deg, #DDD7CE 0%, #ABA49A 35%, #847E75 68%, #CCC6BC 100%);
  border: 3px solid rgba(255, 255, 255, 0.55);
}

.frame-finish-obsidian-matte {
  background: linear-gradient(145deg, #2B303B 0%, #14171F 45%, #0D1016 100%);
  border: 3px solid rgba(255, 255, 255, 0.14);
}

.device-bezel-inner {
  position: relative;
  width: 100%;
  height: 100%;
  background: #06070A;
  overflow: hidden;
  border-radius: inherit;
}

.device-iphone .device-bezel-inner {
  border-radius: 108px;
}

.device-pixel .device-bezel-inner {
  border-radius: 74px;
}

.device-ipad .device-bezel-inner {
  border-radius: 44px;
}

.device-screen {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0B0E14;
}

.screen-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
}

.dynamic-island {
  position: absolute;
  top: 26px;
  left: 50%;
  transform: translateX(-50%);
  width: 248px;
  height: 70px;
  border-radius: 999px;
  background: #050507;
  z-index: 12;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 22px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35), inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.dynamic-island-lens {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #3B4E7A 0%, #111827 55%, #020305 100%);
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.08);
}

.device-punchhole {
  position: absolute;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #27354F 0%, #06070A 70%);
  z-index: 12;
}

.device-camera-ipad {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #1C2331;
  z-index: 12;
}

.home-indicator {
  position: absolute;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%);
  width: 260px;
  height: 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.42);
  mix-blend-mode: difference;
  z-index: 12;
}

.device-btn-left,
.device-btn-right {
  position: absolute;
  width: 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.24);
}
.device-btn-left { left: -6px; }
.device-btn-right { right: -6px; }
.device-btn-action { top: 240px; height: 68px; }
.device-btn-vol-up { top: 348px; height: 124px; }
.device-btn-vol-down { top: 500px; height: 124px; }
.device-btn-side { top: 388px; height: 176px; }
.device-btn-power { top: 260px; height: 96px; }
.device-btn-vol { top: 400px; height: 164px; }
`;
}

function escapeAttr(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
