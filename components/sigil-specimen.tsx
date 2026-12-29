"use client";
import type { Locale } from "../lib/i18n";
import { BrandMark } from "./brand-mark";

/** huanyu-hub 同源四角 L 形测绘角标 + 悬停单次光学扫描微光（零交互拦截） */
export function SurveyCorners() {
  return (
    <>
      <span aria-hidden="true" className="survey-corner tl" />
      <span aria-hidden="true" className="survey-corner tr" />
      <span aria-hidden="true" className="survey-corner bl" />
      <span aria-hidden="true" className="survey-corner br" />
      <span aria-hidden="true" className="survey-scan-sheen" />
    </>
  );
}

/** 母体 huanyu-hub 航天锐翼凤徽精简路径（仅用于标本台血缘派生对照） */
const ORIGIN_PHOENIX_PRIMARY =
  "M86.2 20.6 C82.4 27.1 74.4 38.8 72.7 44 C71.2 48.7 69.6 64.1 70.5 69 C71.7 75.3 78.9 93.2 82.7 98.3 C86.3 103.1 99.7 111.8 106.3 117 C105.1 124.3 101.1 137.9 101.9 143.1 C103.1 149.9 113.8 168 116 174.5 C117.1 177.5 118.3 186.9 117.9 189.9 C117.5 193.4 113.6 203.4 111.9 206.5 C110.6 208.8 105.8 213.8 103.4 216.6 L84.5 209.5 L106.5 190.5 C107 187.2 108.7 181.1 108.4 178.7 C108.2 176.9 105.8 172 104.6 170.8 C102.6 168.7 95.3 163.8 92.7 162.5 C82.6 157.7 50.8 146.1 40.9 140.7 C38.1 139.2 31.8 131.7 30.2 128.9 C28.7 126.1 26.3 116.7 26.1 113.5 C25.9 110.5 27.6 102.7 28.1 98.5 C30.8 103.1 35.3 111.9 37.6 114.9 C39.6 117.5 46.8 124.3 49.5 126.1 C57.7 131.5 80.1 143.8 92 150.6 L88.8 122.7 C81.5 115.4 66.7 102.7 62.6 96.5 C59.3 91.5 54.4 73.7 53.1 67.8 C52.5 65.3 52.5 57.4 53.1 54.8 C53.7 51.8 57.4 43 59.2 40.4 C60.8 38 67.2 31.9 69.6 30.1 C72.6 27.9 81.5 23.2 86.2 20.6 Z M29.4 141.1 C36.3 145 49.6 151.3 53.8 155.1 C58.7 159.5 69.1 176.7 73.8 181.3 C77.4 184.8 88.8 191.4 94.7 195.3 L78 204.8 C74 202.4 66 198.7 63.6 196.4 C58.6 191.7 45.1 176.2 41.6 170.4 C38.2 165 32.8 149.3 29.4 141.1 Z M43.8 56.6 C45.6 65.2 48.1 81.3 50.3 87.2 C51.9 91.8 59.4 104.6 62.5 108.4 C65.9 112.4 76.9 121 82.5 125.9 L82.5 139.7 C73.9 133.9 57.3 124.1 51.8 119.1 C47.9 115.6 38.4 102.9 36.2 98.1 C34.6 94.5 33 82.4 33.7 78.5 C34.6 73.8 41 62.7 43.8 56.6 Z M186.4 30.1 C188.8 31.9 195.2 38 196.8 40.4 C198.6 43 202.3 51.8 202.9 54.8 C203.5 57.4 203.5 65.3 202.9 67.8 C201.6 73.7 196.7 91.5 193.4 96.5 C189.3 102.7 174.5 115.4 167.2 122.7 L164 150.6 C175.9 143.8 198.3 131.5 206.5 126.1 C209.2 124.3 216.4 117.5 218.4 114.9 C220.7 111.9 225.2 103.1 227.9 98.5 C228.4 102.7 230.1 110.5 229.9 113.5 C229.7 116.7 227.3 126.1 225.8 128.9 C224.2 131.7 217.9 139.2 215.1 140.7 C205.2 146.1 173.4 157.7 163.3 162.5 C160.7 163.8 153.4 168.7 151.4 170.8 C150.2 172 147.8 176.9 147.6 178.7 C147.3 181.1 149 187.2 149.5 190.5 L171.5 209.5 L152.6 216.6 C150.2 213.8 145.4 208.8 144.1 206.5 C142.4 203.4 138.5 193.4 138.1 189.9 C137.7 186.9 138.9 177.5 140 174.5 C142.2 168 152.9 149.9 154.1 143.1 C154.9 137.9 150.9 124.3 149.7 117 C156.3 111.8 169.7 103.1 173.3 98.3 C177.1 93.2 184.3 75.3 185.5 69 C186.4 64.1 184.8 48.7 183.3 44 C181.6 38.8 173.6 27.1 169.8 20.6 C174.5 23.2 183.4 27.9 186.4 30.1 Z M214.4 170.4 C210.9 176.2 197.4 191.7 192.4 196.4 C190 198.7 182 202.4 178 204.8 L161.3 195.3 C167.2 191.4 178.6 184.8 182.2 181.3 C186.9 176.7 197.3 159.5 202.2 155.1 C206.4 151.3 219.7 145 226.6 141.1 C223.2 149.3 217.8 165 214.4 170.4 Z M222.3 78.5 C223 82.4 221.4 94.5 219.8 98.1 C217.6 102.9 208.1 115.6 204.2 119.1 C198.7 124.1 182.1 133.9 173.5 139.7 L173.5 125.9 C179.1 121 190.1 112.4 193.5 108.4 C196.6 104.6 204.1 91.8 205.7 87.2 C207.9 81.3 210.4 65.2 212.2 56.6 C215 62.7 221.4 73.8 222.3 78.5 Z";

const ORIGIN_PHOENIX_ACCENT =
  "M144.7 43 C144.9 46.3 146.2 52.5 145.6 54.7 C144.9 57.5 140.4 63.7 138.4 67.2 L148.9 84.1 C146.3 93.8 140 111.4 139.8 118.6 C139.6 124 144.9 137.6 146.8 144.9 C143.1 153 135.6 167.9 133.5 173.9 C132.5 176.8 131.3 185.8 131.6 188.7 C131.9 192 134.9 201.5 136.2 204.5 C137.6 207.8 142.5 215.6 145 219.9 L128.1 236.8 L110 220.9 C112.8 215.8 118.4 206.5 120 202.7 C121.4 199.1 123.5 189.3 124.9 184.1 C120.5 173.5 111.8 153.9 109.1 146.1 C108.3 143.6 107.4 135.6 107.8 133 C108.3 130.1 111.9 121.8 113.2 119.1 C116 113.6 124.3 99.9 128.6 92.4 L126.1 87.4 C124.6 87 121.8 85.9 120.6 86.1 C118.4 86.3 111.8 87.9 109.9 88.9 C108.6 89.6 106.5 92.9 105.2 94.4 L102.5 88 C104.8 83.3 107.9 73.7 110.6 71.1 C114.7 67.3 130.6 60.7 135 57.1 C137.6 54.9 142 46.9 144.7 43 Z";

/** huanyu-sigil examples/01-personal-ip-huanyu 真实编译产物：modern-seal */
function ModernSealSvg({ size, micro = false }: { size: number; micro?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden="true" style={{ display: "block" }}>
      <g transform={micro ? "translate(0 -1.28)" : "translate(0 -2.56)"}>
        <path
          fill="var(--brand-accent)"
          fillRule="evenodd"
          d={
            micro
              ? "M71.16 30 H184.84 A41.16 41.16 0 0 1 226 71.16 V184.84 A41.16 41.16 0 0 1 184.84 226 H71.16 A41.16 41.16 0 0 1 30 184.84 V71.16 A41.16 41.16 0 0 1 71.16 30 Z M78.95 54.34 A24.61 24.61 0 0 0 54.34 78.95 V177.05 A24.61 24.61 0 0 0 78.95 201.66 H177.05 A24.61 24.61 0 0 0 201.66 177.05 V78.95 A24.61 24.61 0 0 0 177.05 54.34 Z"
              : "M69.2 30 H186.8 A39.2 39.2 0 0 1 226 69.2 V186.8 A39.2 39.2 0 0 1 186.8 226 H69.2 A39.2 39.2 0 0 1 30 186.8 V69.2 A39.2 39.2 0 0 1 69.2 30 Z M75.69 50.29 A25.4 25.4 0 0 0 50.29 75.69 V180.31 A25.4 25.4 0 0 0 75.69 205.71 H180.31 A25.4 25.4 0 0 0 205.71 180.31 V75.69 A25.4 25.4 0 0 0 180.31 50.29 Z"
          }
        />
        <path
          fill="var(--ink-primary)"
          d={
            micro
              ? "M70.34 185.66 V128 A57.66 57.66 0 0 1 185.66 128 V185.66 H163.27 V128 A35.27 35.27 0 0 0 92.73 128 V185.66 Z M111.88 167.54 A16.12 16.12 0 1 1 144.12 167.54 A16.12 16.12 0 1 1 111.88 167.54 Z"
              : "M68.29 187.71 V128 A59.71 59.71 0 0 1 187.71 128 V187.71 H169.04 V128 A41.04 41.04 0 0 0 86.96 128 V187.71 Z"
          }
        />
        {!micro && (
          <path
            fill="var(--brand-accent)"
            d="M114.56 172.27 A13.44 13.44 0 1 1 141.44 172.27 A13.44 13.44 0 1 1 114.56 172.27 Z"
          />
        )}
      </g>
    </svg>
  );
}

/** huanyu-sigil examples/02-personal-product-pulsepad 真实编译产物：portal-frame */
function PulsePadSvg({ size, micro = false }: { size: number; micro?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden="true" style={{ display: "block" }}>
      <g transform={micro ? "translate(0 -0.64)" : "translate(0 -1.28)"}>
        <path
          fill="var(--ink-primary)"
          d={
            micro
              ? "M72.32 32 H183.68 A40.32 40.32 0 0 1 224 72.32 V142.91 H189.79 V86 A19.79 19.79 0 0 0 170 66.21 H86 A19.79 19.79 0 0 0 66.21 86 V170 A19.79 19.79 0 0 0 86 189.79 H183.68 V224 H72.32 A40.32 40.32 0 0 1 32 183.68 V72.32 A40.32 40.32 0 0 1 72.32 32 Z"
              : "M70.4 32 H185.6 A38.4 38.4 0 0 1 224 70.4 V144.9 H195.49 V81.8 A21.29 21.29 0 0 0 174.2 60.51 H81.8 A21.29 21.29 0 0 0 60.51 81.8 V174.2 A21.29 21.29 0 0 0 81.8 195.49 H185.6 V224 H70.4 A38.4 38.4 0 0 1 32 185.6 V70.4 A38.4 38.4 0 0 1 70.4 32 Z"
          }
        />
        <path
          fill="var(--brand-primary)"
          d={
            micro
              ? "M132.12 91.22 H146.92 A10.56 10.56 0 0 1 157.48 101.78 V162.22 A10.56 10.56 0 0 1 146.92 172.78 H132.12 A10.56 10.56 0 0 1 121.56 162.22 V101.78 A10.56 10.56 0 0 1 132.12 91.22 Z"
              : "M132.93 87.45 H146.11 A8.38 8.38 0 0 1 154.49 95.83 V168.16 A8.38 8.38 0 0 1 146.11 176.54 H132.93 A8.38 8.38 0 0 1 124.55 168.16 V95.83 A8.38 8.38 0 0 1 132.93 87.45 Z"
          }
        />
      </g>
    </svg>
  );
}

function OriginPhoenixSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden="true" style={{ display: "block" }}>
      <path fill="var(--brand-primary)" fillRule="evenodd" d={ORIGIN_PHOENIX_PRIMARY} />
      <path fill="var(--brand-accent)" d={ORIGIN_PHOENIX_ACCENT} />
    </svg>
  );
}

/** 首页 Hero 右侧东方工程测绘罗盘（呼应 huanyu-hub ArmillarySeal，仅桌面展厅平衡重心） */
export function HeroSurveyDial({ count, locale }: { count: number; locale: Locale }) {
  const isEn = locale === "en";
  const indexCode = String(count).padStart(2, "0");

  return (
    <div className="hero-dial" aria-label={isEn ? `Catalog ${indexCode}` : `目录编号 ${indexCode}`}>
      <div className="hero-dial-ring">
        <svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true" className="hero-dial-svg">
          <circle cx="60" cy="60" r="56" fill="none" stroke="var(--tech-ring)" strokeWidth="1" strokeDasharray="2 4" />
          <circle cx="60" cy="60" r="44" fill="none" stroke="var(--tech-ring)" strokeWidth="1" />
          <line x1="60" y1="2" x2="60" y2="11" stroke="var(--tech-bracket)" strokeWidth="1" />
          <line x1="60" y1="109" x2="60" y2="118" stroke="var(--tech-bracket)" strokeWidth="1" />
          <line x1="2" y1="60" x2="11" y2="60" stroke="var(--tech-bracket)" strokeWidth="1" />
          <line x1="109" y1="60" x2="118" y2="60" stroke="var(--tech-bracket)" strokeWidth="1" />
          <g className="hero-dial-orbit">
            <path d="M60 16 A44 44 0 0 1 98 38" fill="none" stroke="var(--accent-vermilion)" strokeWidth="1.2" opacity="0.7" />
            <circle cx="98" cy="38" r="2.2" fill="var(--accent-vermilion)" />
            <circle cx="22" cy="82" r="2" fill="var(--accent-jade)" />
          </g>
        </svg>
        <div className="hero-dial-mark">
          <BrandMark size={40} detail="standard" />
        </div>
      </div>

      <div className="hero-dial-meta">
        <span className="hero-dial-code">CATALOG / {indexCode}</span>
        <span className="meta-jade">
          {isEn ? `${count} ${count === 1 ? "skill" : "skills"} listed` : `${count} 项已上架技能`}
        </span>
      </div>
    </div>
  );
}

/** 首页旗舰展陈卡右半区：真实视觉标本台（母体→子体血缘 + 三档光学 LOD + 实色票 + 精简基因读数） */
export function SigilFlagshipSpecimen({ locale }: { locale: Locale }) {
  const isEn = locale === "en";

  return (
    <aside className="specimen-box specimen-visual" aria-label="huanyu-sigil visual specimen">
      <div className="specimen-head">
        <span>{isEn ? "SPECIMEN 01 / LIVE OUTPUT" : "实测标本 01 / 血缘派生"}</span>
        <span className="meta-jade">AUDIT 99/100</span>
      </div>

      {/* 主画幅：母体 huanyu-hub → family 继承 → Skillhub 翎阵构元真实产物 */}
      <div className="specimen-stage">
        <div className="specimen-node">
          <div className="specimen-plate">
            <OriginPhoenixSvg size={64} />
          </div>
          <span className="specimen-caption">Origin / huanyu-hub</span>
        </div>

        <div className="specimen-bridge" aria-hidden="true">
          <span className="specimen-bridge-tag">family</span>
          <span className="specimen-bridge-arrow">→</span>
        </div>

        <div className="specimen-node is-child">
          <div className="specimen-plate is-featured">
            <BrandMark size={64} detail="standard" />
          </div>
          <span className="specimen-caption">Child / Skillhub</span>
        </div>
      </div>

      {/* 光学 LOD 尺度检视 + 双主题色票条 */}
      <div className="specimen-metrics">
        <div className="lod-strip" aria-label={isEn ? "Optical LOD scale check" : "光学 LOD 尺寸检视"}>
          <span className="lod-cell">
            <BrandMark size={16} detail="micro" />
            <span className="lod-label">16px</span>
          </span>
          <span className="lod-cell">
            <BrandMark size={24} detail="micro" />
            <span className="lod-label">24px</span>
          </span>
          <span className="lod-cell">
            <BrandMark size={32} detail="standard" />
            <span className="lod-label">32px</span>
          </span>
        </div>

        <div className="swatch-row" aria-label={isEn ? "Inherited palette tokens" : "继承色板"}>
          <span className="swatch-dot" style={{ background: "var(--brand-primary)" }} title="Primary" />
          <span className="swatch-dot" style={{ background: "var(--brand-accent)" }} title="Accent" />
          <span className="swatch-dot" style={{ background: "var(--surface-bg)", border: "1px solid var(--border-strong)" }} title="Surface" />
          <span className="swatch-dot" style={{ background: "var(--ink-primary)" }} title="Ink" />
        </div>
      </div>

      <div className="specimen-foot">
        <span>brand-dna.json / 109 anchors</span>
        <span>{isEn ? "34 touchpoints" : "34 项上线触点"}</span>
      </div>
    </aside>
  );
}

/** 详情页实测交付示例右侧视觉切片：按案例渲染真实编译出的 SVG 交付物 */
export function SigilSampleVisual({ sampleId, locale }: { sampleId: string; locale: Locale }) {
  const isEn = locale === "en";
  const isOrigin = sampleId === "01-personal-ip-huanyu";

  return (
    <div className="sample-visual-grid">
      <div className="sample-mark-tile">
        {isOrigin ? <ModernSealSvg size={68} /> : <PulsePadSvg size={68} />}
        <span className="sample-mark-tag">{isOrigin ? "modern-seal" : "portal-frame"}</span>
      </div>

      <div className="sample-micro-col">
        <div className="sample-micro-row">
          <span className="sample-avatar-circle">
            {isOrigin ? <ModernSealSvg size={28} micro /> : <PulsePadSvg size={28} micro />}
          </span>
          <span className="sample-avatar-squircle">
            {isOrigin ? <ModernSealSvg size={28} micro /> : <PulsePadSvg size={28} micro />}
          </span>
          <span className="sample-micro-16">
            {isOrigin ? <ModernSealSvg size={16} micro /> : <PulsePadSvg size={16} micro />}
            <span>16px</span>
          </span>
        </div>
        <div className="sample-token-line">
          <span>{isOrigin ? (isEn ? "Origin / Greyscale Gate" : "母体 Origin / 灰度裸奔过审") : (isEn ? "Endorsed / Shared Ink & Radius" : "子体 Endorsed / 继承墨色与圆角")}</span>
        </div>
      </div>
    </div>
  );
}
