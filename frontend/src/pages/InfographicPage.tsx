import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Printer } from 'lucide-react';

const TEAM_MEMBERS = [
  { initials: 'AU', name: 'Abdelrahman Usama Abdelrahman Mohamed', tone: 'vb-av-1' },
  { initials: 'AO', name: 'Ahmed Ossama Ahmed Khalil', tone: 'vb-av-2' },
  { initials: 'AA', name: 'Ali Ahmed Mohamed Elmorshedy', tone: 'vb-av-3' },
  { initials: 'HG', name: 'Huda Gaber Saad Hidar', tone: 'vb-av-4' },
  { initials: 'MA', name: 'Mahmoud Abdelnaser Mahmoud Ahmed', tone: 'vb-av-5' },
  { initials: 'WA', name: 'Waheed Ashraf Waheed Dabash', tone: 'vb-av-6' },
] as const;

const POSTER_STYLES = `
  .vb-root *, .vb-root *::before, .vb-root *::after {
    box-sizing: border-box;
  }

  .vb-stage {
    min-height: 100vh;
    background: #E4E0D8;
    padding: 28px 20px 48px;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: #141414;
  }

  .vb-poster {
    width: 1122px;
    min-height: 1587px;
    background-color: #F5F3EE;
    background-image:
      linear-gradient(to right, rgba(20, 20, 20, 0.028) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(20, 20, 20, 0.028) 1px, transparent 1px);
    background-size: 44px 44px;
    color: #141414;
    box-shadow: 0 30px 90px -20px rgba(20, 20, 20, 0.22);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 26px 32px 26px;
    gap: 18px;
    position: relative;
    overflow: hidden;
  }

  .vb-masthead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 14px;
    border-bottom: 1px solid #DFDBD2;
  }

  .vb-wordmark {
    display: inline-flex;
    align-items: flex-start;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.045em;
    line-height: 1;
    color: #141414;
  }

  .vb-wordmark sup {
    font-size: 9px;
    font-weight: 600;
    margin-left: 2px;
    margin-top: 1px;
  }

  .vb-masthead-meta {
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #73706A;
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }

  .vb-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: #3B4FE4;
    display: inline-block;
    flex-shrink: 0;
  }

  .vb-dot-emerald {
    background: #16A34A;
  }

  .vb-hero {
    display: grid;
    grid-template-columns: 1.02fr 1.08fr;
    gap: 20px;
    align-items: stretch;
  }

  .vb-hero-left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 6px 4px 4px 0;
  }

  .vb-status-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: fit-content;
    padding: 6px 12px;
    border-radius: 999px;
    background: #FFFFFF;
    border: 1px solid #DFDBD2;
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #494641;
    margin-bottom: 14px;
  }

  .vb-hero-title {
    font-size: 86px;
    font-weight: 800;
    letter-spacing: -0.055em;
    line-height: 0.88;
    color: #141414;
    margin: 0 0 14px 0;
  }

  .vb-hero-title span {
    color: #3B4FE4;
  }

  .vb-hero-sub {
    font-size: 15.5px;
    line-height: 1.5;
    color: #494641;
    max-width: 470px;
    font-weight: 450;
    letter-spacing: -0.01em;
    margin: 0;
  }

  .vb-hero-sub strong {
    color: #141414;
    font-weight: 650;
  }

  .vb-metric-pills {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 18px;
  }

  .vb-metric-pill {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 12px;
    background: #FFFFFF;
    border: 1px solid #DFDBD2;
    font-size: 11px;
    font-weight: 600;
    color: #141414;
    box-shadow: 0 8px 24px -16px rgba(20, 20, 20, 0.12);
  }

  .vb-metric-code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5px;
    font-weight: 700;
    color: #3B4FE4;
    background: #EEF1FE;
    padding: 2px 6px;
    border-radius: 6px;
    flex-shrink: 0;
  }

  .vb-hero-showcase {
    background: #EAE6DF;
    border: 1px solid #DFDBD2;
    border-radius: 20px;
    padding: 16px;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-shadow: 0 20px 50px -20px rgba(20, 20, 20, 0.08);
    overflow: hidden;
  }

  .vb-mockups-wrap {
    position: relative;
    height: 218px;
  }

  .vb-mock-store {
    position: absolute;
    top: 0;
    left: 0;
    width: 60%;
    background: #F5F3EE;
    border: 1px solid #DFDBD2;
    border-radius: 14px;
    padding: 10px 12px 12px;
    box-shadow: 0 18px 40px -18px rgba(20, 20, 20, 0.16);
  }

  .vb-browser-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 7px;
    margin-bottom: 9px;
    border-bottom: 1px solid #DFDBD2;
  }

  .vb-dots {
    display: flex;
    gap: 4px;
  }

  .vb-dots i {
    width: 5px;
    height: 5px;
    border-radius: 999px;
    background: #CFCBC2;
    display: block;
  }

  .vb-url-pill {
    font-family: 'JetBrains Mono', monospace;
    font-size: 8px;
    color: #73706A;
    background: #FFFFFF;
    border: 1px solid #DFDBD2;
    padding: 2px 7px;
    border-radius: 999px;
  }

  .vb-store-kicker {
    font-family: 'JetBrains Mono', monospace;
    font-size: 7.5px;
    color: #73706A;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 4px;
  }

  .vb-store-h {
    font-size: 18px;
    font-weight: 750;
    letter-spacing: -0.04em;
    line-height: 0.98;
    color: #141414;
    margin-bottom: 8px;
  }

  .vb-store-cta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: #141414;
    color: #F5F3EE;
    font-size: 8px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: 4px;
    margin-bottom: 10px;
  }

  .vb-mini-cards {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .vb-mini-card {
    background: #DCDAD5;
    border-radius: 6px;
    height: 44px;
    padding: 5px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }

  .vb-mini-card span {
    font-size: 6.8px;
    font-weight: 700;
    color: #141414;
    background: rgba(245, 243, 238, 0.9);
    padding: 1.5px 4px;
    border-radius: 3px;
    width: fit-content;
  }

  .vb-mock-admin {
    position: absolute;
    top: 22px;
    right: 0;
    width: 55%;
    background: #FFFFFF;
    border: 1px solid #DFDBD2;
    border-radius: 14px;
    padding: 11px 13px 12px;
    box-shadow: 0 24px 48px -18px rgba(20, 20, 20, 0.22);
  }

  .vb-admin-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 8px;
  }

  .vb-admin-label {
    font-size: 8.5px;
    font-weight: 600;
    color: #73706A;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .vb-admin-rev {
    font-size: 19px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #141414;
    line-height: 1.1;
    margin-top: 2px;
  }

  .vb-emerald-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 8.5px;
    font-weight: 700;
    color: #16A34A;
    background: #ECFDF3;
    border: 1px solid #BBF7D0;
    padding: 3px 7px;
    border-radius: 999px;
  }

  .vb-admin-charts {
    display: grid;
    grid-template-columns: 1.35fr 0.85fr;
    gap: 8px;
    align-items: center;
    padding-top: 4px;
    border-top: 1px solid #F0EDE6;
  }

  .vb-telemetry {
    margin-top: 10px;
    background: #141414;
    color: #F5F3EE;
    border-radius: 12px;
    padding: 9px 13px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5px;
  }

  .vb-telemetry-left {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #D8D4CC;
  }

  .vb-telemetry-method {
    color: #A8B3FF;
    font-weight: 700;
  }

  .vb-telemetry-ok {
    color: #4ADE80;
    font-weight: 700;
    white-space: nowrap;
  }

  .vb-card {
    background: #FFFFFF;
    border: 1px solid #DFDBD2;
    border-radius: 18px;
    padding: 18px 20px;
    box-shadow: 0 20px 50px -20px rgba(20, 20, 20, 0.08);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .vb-card-sand {
    background: #EAE6DF;
  }

  .vb-card-kicker {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }

  .vb-kicker-text {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    color: #73706A;
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .vb-kicker-num {
    color: #3B4FE4;
  }

  .vb-kicker-ar {
    font-family: 'Cairo', 'Inter', sans-serif;
    font-size: 11.5px;
    font-weight: 700;
    color: #141414;
    direction: rtl;
  }

  .vb-row-1 {
    display: grid;
    grid-template-columns: 444px 1fr;
    gap: 16px;
    align-items: stretch;
  }

  .vb-team-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 1fr;
    gap: 10px;
    margin-bottom: 12px;
  }

  .vb-member {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 10px;
    border-radius: 12px;
    background: #F5F3EE;
    border: 1px solid #EAE6DD;
    min-height: 54px;
  }

  .vb-avatar {
    width: 28px;
    height: 28px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    flex-shrink: 0;
  }

  .vb-av-1 { background: #E6E2D8; color: #4A4843; }
  .vb-av-2 { background: #DFE5F5; color: #3B4FE4; }
  .vb-av-3 { background: #E1EFE6; color: #166534; }
  .vb-av-4 { background: #F1E4DF; color: #9A3412; }
  .vb-av-5 { background: #E8E2F2; color: #5B21B6; }
  .vb-av-6 { background: #E6EAEF; color: #334155; }

  .vb-member-name {
    font-size: 10.2px;
    font-weight: 600;
    line-height: 1.32;
    color: #141414;
    letter-spacing: -0.01em;
  }

  .vb-team-footer {
    border-top: 1px solid #DFDBD2;
    padding-top: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 10.2px;
    color: #73706A;
  }

  .vb-team-footer strong {
    color: #141414;
    font-weight: 650;
  }

  .vb-arch-surface {
    border-radius: 14px;
    border: 1px solid #ECE8DF;
    background-color: #FCFBF9;
    background-image: radial-gradient(#D8D4CC 0.85px, transparent 0.85px);
    background-size: 14px 14px;
    padding: 12px 10px;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .vb-section-bar {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 2px 2px 0;
  }

  .vb-section-title {
    font-size: 15px;
    font-weight: 750;
    letter-spacing: -0.025em;
    color: #141414;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0;
  }

  .vb-section-sub {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5px;
    color: #73706A;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .vb-pillars-top {
    display: grid;
    grid-template-columns: 1.04fr 0.96fr;
    gap: 16px;
  }

  .vb-pillars-bottom {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 16px;
  }

  .vb-pillar-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 6px;
  }

  .vb-pillar-num {
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    font-weight: 700;
    color: #3B4FE4;
    margin-bottom: 2px;
  }

  .vb-pillar-title {
    font-size: 14.5px;
    font-weight: 750;
    letter-spacing: -0.025em;
    color: #141414;
    line-height: 1.18;
    margin: 0;
  }

  .vb-chip {
    font-family: 'JetBrains Mono', monospace;
    font-size: 8.8px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: 999px;
    background: #F5F3EE;
    border: 1px solid #DFDBD2;
    color: #494641;
    white-space: nowrap;
  }

  .vb-chip-cobalt {
    background: #EEF1FE;
    border-color: #C7D2FE;
    color: #3B4FE4;
  }

  .vb-pillar-desc {
    font-size: 11px;
    line-height: 1.5;
    color: #494641;
    margin: 0 0 11px 0;
  }

  .vb-code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    background: rgba(20, 20, 20, 0.055);
    padding: 1px 4px;
    border-radius: 4px;
    color: #141414;
  }

  .vb-viz-well {
    background: #F5F3EE;
    border: 1px solid #E8E4DB;
    border-radius: 13px;
    padding: 9px 10px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .vb-card-sand .vb-viz-well {
    background: #FFFFFF;
    border-color: #DFDBD2;
  }

  .vb-footer {
    background: #141414;
    color: #F5F3EE;
    border-radius: 14px;
    padding: 14px 22px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .vb-footer-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    color: #FFFFFF;
  }

  .vb-footer-accent {
    color: #A8B3FF;
  }

  @media (max-width: 1160px) {
    .vb-stage {
      justify-content: flex-start;
      overflow-x: auto;
    }
  }

  @page {
    size: A3 portrait;
    margin: 0;
  }

  @media print {
    html, body {
      width: 297mm;
      height: 420mm;
      background: #F5F3EE !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .vb-no-print {
      display: none !important;
    }
    .vb-stage {
      padding: 0 !important;
      min-height: 420mm !important;
      height: 420mm !important;
      background: #F5F3EE !important;
    }
    .vb-poster {
      width: 297mm !important;
      min-height: 420mm !important;
      height: 420mm !important;
      box-shadow: none !important;
      break-inside: avoid;
    }
  }
`;

export function InfographicPage() {
  const posterRef = useRef<HTMLElement>(null);
  const [exportStatus, setExportStatus] = useState<'idle' | 'rendering' | 'done'>('idle');

  const handleDownloadPng = async () => {
    const poster = posterRef.current;
    if (!poster) return;

    setExportStatus('rendering');
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const rect = poster.getBoundingClientRect();
      const width = Math.ceil(rect.width);
      const height = Math.ceil(rect.height);
      const scale = 2;

      const clone = poster.cloneNode(true) as HTMLElement;
      clone.style.margin = '0';
      clone.style.boxShadow = 'none';
      clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');

      const xhtml = new XMLSerializer().serializeToString(clone);
      const svgMarkup =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
        `<style>${POSTER_STYLES.replace(/<\/style/gi, '')}</style>` +
        `<foreignObject width="100%" height="100%">` +
        `<div xmlns="http://www.w3.org/1999/xhtml" class="vb-root">${xhtml}</div>` +
        `</foreignObject></svg>`;

      const img = new Image();
      const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup);

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to rasterize poster SVG'));
        img.src = dataUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');

      ctx.fillStyle = '#F5F3EE';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'VAYRO-Infographic.png';
      link.href = pngUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportStatus('done');
      window.setTimeout(() => setExportStatus('idle'), 2200);
    } catch (err) {
      console.error('PNG export failed:', err);
      window.alert(
        'Direct PNG export could not complete in this browser. Use "Print / Save PDF" to export at full vector quality.'
      );
      setExportStatus('idle');
    }
  };

  return (
    <div className="vb-root">
      <style id="vayro-poster-styles">{POSTER_STYLES}</style>

      {/* Floating Export Controls (Hidden on Print) */}
      <div
        role="toolbar"
        aria-label="Poster export controls"
        className="vb-no-print fixed top-4 right-5 z-50 flex items-center gap-2 p-2 rounded-xl bg-white/90 backdrop-blur-md border border-[#DFDBD2] shadow-[0_12px_32px_-10px_rgba(20,20,20,0.18)]"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-lg border border-[#DFDBD2] bg-[#F5F3EE] hover:border-[#141414] hover:bg-white text-[11.5px] font-semibold text-[#141414] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span>Storefront</span>
        </Link>

        <button
          type="button"
          onClick={() => void handleDownloadPng()}
          disabled={exportStatus === 'rendering'}
          className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-lg bg-[#141414] hover:bg-[#292929] disabled:opacity-60 text-[#F5F3EE] text-[11.5px] font-semibold transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span>
            {exportStatus === 'rendering'
              ? 'Rendering 2x PNG…'
              : exportStatus === 'done'
                ? 'Downloaded PNG!'
                : 'Download PNG (2x)'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-lg border border-[#DFDBD2] bg-[#F5F3EE] hover:border-[#141414] hover:bg-white text-[#141414] text-[11.5px] font-semibold transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <div className="vb-stage">
        <article ref={posterRef} id="vayro-poster" className="vb-poster">
          {/* TOP EDITORIAL MASTHEAD */}
          <header className="vb-masthead">
            <div className="vb-wordmark">
              VAYRO<sup>&reg;</sup>
            </div>
            <div className="vb-masthead-meta">
              <span className="vb-dot" />
              <span>Graduation Project 2026 &bull; Computer Science &amp; Engineering</span>
            </div>
          </header>

          {/* SPLIT HERO SHOWCASE */}
          <section className="vb-hero">
            <div className="vb-hero-left">
              <div>
                <div className="vb-status-pill">
                  <span className="vb-dot" />
                  <span>Production-Grade Full-Stack Architecture</span>
                </div>
                <h1 className="vb-hero-title">
                  VAYRO<span>.</span>
                </h1>
                <p className="vb-hero-sub">
                  A High-Performance, Secure, <strong>Modular Monolith E-Commerce Platform</strong>{' '}
                  engineered with <strong>Go &amp; React</strong> for transactional reliability and
                  editorial precision.
                </p>
              </div>

              <div className="vb-metric-pills">
                <div className="vb-metric-pill">
                  <span className="vb-metric-code">GO</span>
                  <span>Go 1.25 + pgxpool</span>
                </div>
                <div className="vb-metric-pill">
                  <span className="vb-metric-code">UI</span>
                  <span>React 19 + TypeScript</span>
                </div>
                <div className="vb-metric-pill">
                  <span className="vb-metric-code">SQL</span>
                  <span>12 SQL Migrations</span>
                </div>
                <div className="vb-metric-pill">
                  <span
                    className="vb-metric-code"
                    style={{ color: '#16A34A', background: '#ECFDF3' }}
                  >
                    0
                  </span>
                  <span>Overselling Race Conditions</span>
                </div>
              </div>
            </div>

            {/* Right Hero: Overlapping Miniaturized VAYRO Browser UI Mockups */}
            <div className="vb-hero-showcase">
              <div className="vb-mockups-wrap">
                <div className="vb-mock-store">
                  <div className="vb-browser-bar">
                    <div className="vb-dots">
                      <i />
                      <i />
                      <i />
                    </div>
                    <span className="vb-url-pill">vayro.store / everyday-edit</span>
                  </div>
                  <div className="vb-store-kicker">
                    <span className="vb-dot" style={{ width: '4px', height: '4px' }} />
                    <span>The everyday edit</span>
                  </div>
                  <div className="vb-store-h">
                    Wear your
                    <br />
                    own way<span style={{ color: '#3B4FE4' }}>.</span>
                  </div>
                  <div className="vb-store-cta">Shop the edit &rarr;</div>
                  <div className="vb-mini-cards">
                    <div className="vb-mini-card" style={{ background: '#E6E3DC' }}>
                      <span>Boxy Tee</span>
                    </div>
                    <div className="vb-mini-card" style={{ background: '#3A3A3A' }}>
                      <span style={{ background: '#141414', color: '#F5F3EE' }}>Hoodie</span>
                    </div>
                    <div className="vb-mini-card" style={{ background: '#B5AF9E' }}>
                      <span>Trouser</span>
                    </div>
                  </div>
                </div>

                <div className="vb-mock-admin">
                  <div className="vb-browser-bar" style={{ marginBottom: '8px' }}>
                    <div className="vb-dots">
                      <i />
                      <i />
                      <i />
                    </div>
                    <span className="vb-url-pill">/admin &middot; &#8984;K</span>
                  </div>
                  <div className="vb-admin-head">
                    <div>
                      <div className="vb-admin-label">Total Revenue (30d)</div>
                      <div className="vb-admin-rev">EGP 274,920</div>
                    </div>
                    <span className="vb-emerald-pill">&nearr; +18.6%</span>
                  </div>
                  <div className="vb-admin-charts">
                    <svg
                      viewBox="0 0 150 66"
                      width="100%"
                      height="64"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="vb-spark-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B4FE4" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#3B4FE4" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="58" x2="150" y2="58" stroke="#EFECE6" strokeWidth="1" />
                      <line
                        x1="0"
                        y1="32"
                        x2="150"
                        y2="32"
                        stroke="#EFECE6"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                      <path
                        d="M 4 50 L 26 43 L 48 46 L 70 31 L 92 35 L 116 19 L 146 11 L 146 58 L 4 58 Z"
                        fill="url(#vb-spark-fill)"
                      />
                      <polyline
                        points="4,50 26,43 48,46 70,31 92,35 116,19 146,11"
                        fill="none"
                        stroke="#3B4FE4"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="146" cy="11" r="3" fill="#3B4FE4" />
                    </svg>

                    <svg
                      viewBox="0 0 74 74"
                      width="66"
                      height="66"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                      style={{ margin: '0 auto' }}
                    >
                      <circle cx="37" cy="37" r="26" fill="none" stroke="#EAE6DF" strokeWidth="9" />
                      <circle
                        cx="37"
                        cy="37"
                        r="26"
                        fill="none"
                        stroke="#3B4FE4"
                        strokeWidth="9"
                        strokeDasharray="68 96"
                        strokeDashoffset="18"
                      />
                      <circle
                        cx="37"
                        cy="37"
                        r="26"
                        fill="none"
                        stroke="#8C99F0"
                        strokeWidth="9"
                        strokeDasharray="44 120"
                        strokeDashoffset="-52"
                      />
                      <text
                        x="37"
                        y="36"
                        textAnchor="middle"
                        fill="#141414"
                        fontFamily="Inter, sans-serif"
                        fontSize="13"
                        fontWeight="800"
                      >
                        4
                      </text>
                      <text
                        x="37"
                        y="46"
                        textAnchor="middle"
                        fill="#73706A"
                        fontFamily="Inter, sans-serif"
                        fontSize="6.5"
                        fontWeight="600"
                      >
                        categories
                      </text>
                    </svg>
                  </div>
                </div>
              </div>

              <div className="vb-telemetry">
                <div className="vb-telemetry-left">
                  <span className="vb-dot vb-dot-emerald" />
                  <span className="vb-telemetry-method">POST</span>
                  <span>/api/v1/storefront/checkouts</span>
                </div>
                <span className="vb-telemetry-ok">201 Created &bull; Atomic Lock Verified</span>
              </div>
            </div>
          </section>

          {/* BENTO ROW 1: TEAM CREDITS + SYSTEM ARCHITECTURE */}
          <section className="vb-row-1">
            <aside className="vb-card" aria-label="Team Credits">
              <div>
                <div className="vb-card-kicker">
                  <span className="vb-kicker-text">
                    <span className="vb-dot" />
                    <span>Prepared By</span>
                  </span>
                  <span className="vb-chip">6 Members</span>
                </div>

                <div className="vb-team-grid">
                  {TEAM_MEMBERS.map((member) => (
                    <div key={member.initials} className="vb-member">
                      <div className={`vb-avatar ${member.tone}`}>{member.initials}</div>
                      <div className="vb-member-name">{member.name}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="vb-team-footer">
                <span>Supervised by</span>
                <strong>Graduation Project Committee &bull; CS &amp; Engineering</strong>
              </div>
            </aside>

            <div className="vb-card">
              <div className="vb-card-kicker">
                <span className="vb-kicker-text">
                  <span className="vb-kicker-num">01 /</span>
                  <span>Modular Monolith &amp; Dual-Binary Architecture</span>
                </span>
                <span className="vb-chip vb-chip-cobalt">cmd/api + cmd/worker</span>
              </div>

              <div className="vb-arch-surface">
                <svg
                  viewBox="0 0 580 226"
                  width="100%"
                  height="218"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Dual-Binary System Architecture Diagram"
                >
                  <defs>
                    <marker
                      id="vb-arw-c"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5.5"
                      markerHeight="5.5"
                      orient="auto"
                    >
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#3B4FE4" />
                    </marker>
                  </defs>

                  <rect
                    x="6"
                    y="34"
                    width="128"
                    height="156"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#DFDBD2"
                    strokeWidth="1.2"
                  />
                  <rect x="16" y="46" width="70" height="17" rx="8.5" fill="#EEF1FE" />
                  <text
                    x="51"
                    y="57.5"
                    textAnchor="middle"
                    fill="#3B4FE4"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                    fontWeight="700"
                  >
                    REACT SPA
                  </text>
                  <text
                    x="16"
                    y="81"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="11"
                    fontWeight="700"
                  >
                    React + Vite + TS
                  </text>
                  <text x="16" y="96" fill="#73706A" fontFamily="Inter, sans-serif" fontSize="8.5">
                    TanStack Query Client
                  </text>
                  <rect
                    x="16"
                    y="109"
                    width="108"
                    height="30"
                    rx="7"
                    fill="#F5F3EE"
                    stroke="#E2DFD8"
                    strokeWidth="1"
                  />
                  <text
                    x="24"
                    y="122"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    Storefront (/shop)
                  </text>
                  <text
                    x="24"
                    y="133"
                    fill="#73706A"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                  >
                    Cookie + CSRF
                  </text>
                  <rect x="16" y="146" width="108" height="32" rx="7" fill="#141414" />
                  <text
                    x="24"
                    y="160"
                    fill="#FFFFFF"
                    fontFamily="Inter, sans-serif"
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    Admin (/admin)
                  </text>
                  <text
                    x="24"
                    y="171"
                    fill="#A8B3FF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                  >
                    RBAC + &#8984;K Search
                  </text>

                  <line
                    x1="134"
                    y1="88"
                    x2="168"
                    y2="88"
                    stroke="#3B4FE4"
                    strokeWidth="1.6"
                    markerEnd="url(#vb-arw-c)"
                  />
                  <text
                    x="151"
                    y="80"
                    textAnchor="middle"
                    fill="#3B4FE4"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                    fontWeight="600"
                  >
                    /api/v1
                  </text>

                  <rect
                    x="174"
                    y="8"
                    width="246"
                    height="146"
                    rx="14"
                    fill="#FFFFFF"
                    stroke="#141414"
                    strokeWidth="1.4"
                  />
                  <text
                    x="188"
                    y="29"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="10.5"
                    fontWeight="800"
                  >
                    Go HTTP API Binary
                  </text>
                  <rect x="352" y="16" width="56" height="18" rx="9" fill="#141414" />
                  <text
                    x="380"
                    y="28"
                    textAnchor="middle"
                    fill="#F5F3EE"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8"
                    fontWeight="600"
                  >
                    cmd/api
                  </text>

                  <rect
                    x="186"
                    y="42"
                    width="222"
                    height="22"
                    rx="11"
                    fill="#EEF1FE"
                    stroke="#C7D2FE"
                    strokeWidth="1"
                  />
                  <circle cx="198" cy="53" r="3" fill="#3B4FE4" />
                  <text
                    x="207"
                    y="56.5"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="9"
                    fontWeight="600"
                  >
                    Identity &amp; Google OAuth 2.0
                  </text>

                  <rect
                    x="186"
                    y="70"
                    width="222"
                    height="22"
                    rx="11"
                    fill="#F5F3EE"
                    stroke="#DFDBD2"
                    strokeWidth="1"
                  />
                  <circle cx="198" cy="81" r="3" fill="#16A34A" />
                  <text
                    x="207"
                    y="84.5"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="9"
                    fontWeight="600"
                  >
                    Cart &amp; Atomic Checkout (FOR UPDATE)
                  </text>

                  <rect
                    x="186"
                    y="98"
                    width="222"
                    height="22"
                    rx="11"
                    fill="#F5F3EE"
                    stroke="#DFDBD2"
                    strokeWidth="1"
                  />
                  <circle cx="198" cy="109" r="3" fill="#141414" />
                  <text
                    x="207"
                    y="112.5"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="9"
                    fontWeight="600"
                  >
                    Catalog &amp; Double-Entry Stock Ledger
                  </text>

                  <rect
                    x="186"
                    y="125"
                    width="222"
                    height="22"
                    rx="11"
                    fill="#F5F3EE"
                    stroke="#DFDBD2"
                    strokeWidth="1"
                  />
                  <circle cx="198" cy="136" r="3" fill="#73706A" />
                  <text
                    x="207"
                    y="139.5"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="9"
                    fontWeight="600"
                  >
                    Orders, Discounts, Analytics &amp; Settings
                  </text>

                  <rect
                    x="174"
                    y="164"
                    width="246"
                    height="54"
                    rx="12"
                    fill="#EAE6DF"
                    stroke="#141414"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                  <rect x="186" y="175" width="74" height="17" rx="8.5" fill="#3B4FE4" />
                  <text
                    x="223"
                    y="186.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8"
                    fontWeight="700"
                  >
                    cmd/worker
                  </text>
                  <text
                    x="268"
                    y="187"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    Background Worker
                  </text>
                  <text x="186" y="206" fill="#494641" fontFamily="Inter, sans-serif" fontSize="8.5">
                    Session &amp; Stale Guest Cart GC (Graceful Ticker)
                  </text>

                  <line
                    x1="420"
                    y1="88"
                    x2="454"
                    y2="88"
                    stroke="#3B4FE4"
                    strokeWidth="1.6"
                    markerEnd="url(#vb-arw-c)"
                  />
                  <text
                    x="437"
                    y="80"
                    textAnchor="middle"
                    fill="#3B4FE4"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                    fontWeight="600"
                  >
                    sqlc
                  </text>
                  <path
                    d="M 420 191 Q 440 191 454 156"
                    fill="none"
                    stroke="#3B4FE4"
                    strokeWidth="1.4"
                    strokeDasharray="3 2"
                    markerEnd="url(#vb-arw-c)"
                  />

                  <rect x="460" y="30" width="114" height="164" rx="14" fill="#141414" />
                  <ellipse
                    cx="517"
                    cy="54"
                    rx="34"
                    ry="9"
                    fill="#262626"
                    stroke="#3B4FE4"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M 483 54 L 483 84 A 34 9 0 0 0 551 84 L 551 54"
                    fill="#1D1D1D"
                    stroke="#3B4FE4"
                    strokeWidth="1.4"
                  />
                  <text
                    x="517"
                    y="108"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="Inter, sans-serif"
                    fontSize="11"
                    fontWeight="700"
                  >
                    PostgreSQL
                  </text>
                  <text
                    x="517"
                    y="122"
                    textAnchor="middle"
                    fill="#A8B3FF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8"
                  >
                    sqlc + ACID Tx
                  </text>
                  <line x1="474" y1="133" x2="560" y2="133" stroke="#2F2F2F" strokeWidth="1" />
                  <text
                    x="517"
                    y="148"
                    textAnchor="middle"
                    fill="#D8D4CC"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                  >
                    12 Migrations
                  </text>
                  <text
                    x="517"
                    y="162"
                    textAnchor="middle"
                    fill="#D8D4CC"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                  >
                    pgxpool / WithTx
                  </text>
                  <text
                    x="517"
                    y="176"
                    textAnchor="middle"
                    fill="#4ADE80"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                  >
                    FOR UPDATE
                  </text>
                </svg>
              </div>
            </div>
          </section>

          {/* SECTION 2 TITLE BAR */}
          <div className="vb-section-bar">
            <h2 className="vb-section-title">
              <span className="vb-kicker-num" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                02 /
              </span>
              <span>The 5 Engineering Pillars</span>
            </h2>
            <span className="vb-section-sub">
              Verified Correctness &bull; Concurrency &bull; Zero-Trust Security
            </span>
          </div>

          {/* BENTO ROW 2A: TOP 2 SIGNATURE PILLARS */}
          <section className="vb-pillars-top">
            <div className="vb-card vb-card-sand">
              <div>
                <div className="vb-pillar-head">
                  <div>
                    <div className="vb-pillar-num">01 &middot; CONCURRENCY</div>
                    <h3 className="vb-pillar-title">Atomic Inventory Protection</h3>
                  </div>
                  <span className="vb-chip vb-chip-cobalt">SELECT ... FOR UPDATE</span>
                </div>
                <p className="vb-pillar-desc">
                  Deterministic variant-ID sorting + row-level PostgreSQL locking eliminates
                  overselling under simultaneous flash-sale checkouts—verified by our 10-goroutine
                  last-unit test.
                </p>
              </div>
              <div className="vb-viz-well">
                <svg
                  viewBox="0 0 490 100"
                  width="100%"
                  height="96"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="10 Goroutines concurrency lane"
                >
                  <defs>
                    <marker
                      id="vb-arw-p1"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto"
                    >
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#141414" />
                    </marker>
                  </defs>
                  <rect
                    x="4"
                    y="10"
                    width="124"
                    height="80"
                    rx="10"
                    fill="#F5F3EE"
                    stroke="#DFDBD2"
                    strokeWidth="1.2"
                  />
                  <text
                    x="66"
                    y="28"
                    textAnchor="middle"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="10"
                    fontWeight="700"
                  >
                    10 Goroutines
                  </text>
                  <text
                    x="66"
                    y="41"
                    textAnchor="middle"
                    fill="#73706A"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                  >
                    Concurrent Race
                  </text>
                  <g transform="translate(16, 51)">
                    <rect x="0" y="0" width="16" height="12" rx="3" fill="#3B4FE4" />
                    <rect x="20" y="0" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="40" y="0" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="60" y="0" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="80" y="0" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="0" y="16" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="20" y="16" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="40" y="16" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="60" y="16" width="16" height="12" rx="3" fill="#141414" />
                    <rect x="80" y="16" width="16" height="12" rx="3" fill="#141414" />
                  </g>

                  <line
                    x1="128"
                    y1="50"
                    x2="160"
                    y2="50"
                    stroke="#141414"
                    strokeWidth="1.5"
                    markerEnd="url(#vb-arw-p1)"
                  />

                  <rect x="166" y="10" width="144" height="80" rx="10" fill="#141414" />
                  <text
                    x="238"
                    y="30"
                    textAnchor="middle"
                    fill="#A8B3FF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    SELECT ... FOR UPDATE
                  </text>
                  <rect
                    x="188"
                    y="40"
                    width="100"
                    height="22"
                    rx="11"
                    fill="#262626"
                    stroke="#3B4FE4"
                    strokeWidth="1.1"
                  />
                  <text
                    x="238"
                    y="54"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    1 UNIT IN STOCK
                  </text>
                  <text
                    x="238"
                    y="78"
                    textAnchor="middle"
                    fill="#D8D4CC"
                    fontFamily="Inter, sans-serif"
                    fontSize="8"
                  >
                    Final Stock = 0
                  </text>

                  <line
                    x1="310"
                    y1="32"
                    x2="342"
                    y2="28"
                    stroke="#16A34A"
                    strokeWidth="1.5"
                    markerEnd="url(#vb-arw-p1)"
                  />
                  <line
                    x1="310"
                    y1="68"
                    x2="342"
                    y2="72"
                    stroke="#E11D48"
                    strokeWidth="1.5"
                    markerEnd="url(#vb-arw-p1)"
                  />

                  <rect
                    x="348"
                    y="10"
                    width="138"
                    height="35"
                    rx="10"
                    fill="#ECFDF3"
                    stroke="#86EFAC"
                    strokeWidth="1.2"
                  />
                  <text
                    x="417"
                    y="25"
                    textAnchor="middle"
                    fill="#15803D"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fontWeight="700"
                  >
                    1 &times; 201 Created
                  </text>
                  <text
                    x="417"
                    y="37"
                    textAnchor="middle"
                    fill="#166534"
                    fontFamily="Inter, sans-serif"
                    fontSize="8"
                  >
                    Atomic commit
                  </text>

                  <rect
                    x="348"
                    y="55"
                    width="138"
                    height="35"
                    rx="10"
                    fill="#FFF1F2"
                    stroke="#FDA4AF"
                    strokeWidth="1.2"
                  />
                  <text
                    x="417"
                    y="70"
                    textAnchor="middle"
                    fill="#BE123C"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fontWeight="700"
                  >
                    9 &times; 409 Conflict
                  </text>
                  <text
                    x="417"
                    y="82"
                    textAnchor="middle"
                    fill="#9F1239"
                    fontFamily="Inter, sans-serif"
                    fontSize="8"
                  >
                    INSUFFICIENT_STOCK
                  </text>
                </svg>
              </div>
            </div>

            <div className="vb-card vb-card-sand">
              <div>
                <div className="vb-pillar-head">
                  <div>
                    <div className="vb-pillar-num">02 &middot; ZERO-TRUST AUTH</div>
                    <h3 className="vb-pillar-title">Google OAuth 2.0 &amp; Security</h3>
                  </div>
                  <span className="vb-chip">OAuth 2.0 + Argon2id</span>
                </div>
                <p className="vb-pillar-desc">
                  Passwordless Google OAuth 2.0 with <span className="vb-code">state</span> cookies
                  alongside Argon2id local auth, strict audience-scoped{' '}
                  <span className="vb-code">HttpOnly</span> cookies, constant-time{' '}
                  <span className="vb-code">X-CSRF-Token</span>, and staff RBAC.
                </p>
              </div>
              <div className="vb-viz-well">
                <svg
                  viewBox="0 0 450 100"
                  width="100%"
                  height="96"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Google OAuth 2.0 and Zero-Trust Auth diagram"
                >
                  <defs>
                    <marker
                      id="vb-arw-p2"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto"
                    >
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#3B4FE4" />
                    </marker>
                  </defs>
                  <rect
                    x="4"
                    y="10"
                    width="124"
                    height="35"
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#DFDBD2"
                    strokeWidth="1.2"
                  />
                  <circle cx="20" cy="27.5" r="5" fill="#3B4FE4" />
                  <text
                    x="31"
                    y="25"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="9"
                    fontWeight="700"
                  >
                    Google OAuth2
                  </text>
                  <text
                    x="31"
                    y="37"
                    fill="#73706A"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                  >
                    state + auth code
                  </text>

                  <rect
                    x="4"
                    y="55"
                    width="124"
                    height="35"
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#DFDBD2"
                    strokeWidth="1.2"
                  />
                  <circle cx="20" cy="72.5" r="5" fill="#141414" />
                  <text
                    x="31"
                    y="70"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="9"
                    fontWeight="700"
                  >
                    Argon2id Hash
                  </text>
                  <text
                    x="31"
                    y="82"
                    fill="#73706A"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                  >
                    64 MiB &middot; 3 iters
                  </text>

                  <line
                    x1="128"
                    y1="27"
                    x2="156"
                    y2="44"
                    stroke="#3B4FE4"
                    strokeWidth="1.4"
                    markerEnd="url(#vb-arw-p2)"
                  />
                  <line
                    x1="128"
                    y1="72"
                    x2="156"
                    y2="56"
                    stroke="#3B4FE4"
                    strokeWidth="1.4"
                    markerEnd="url(#vb-arw-p2)"
                  />

                  <rect x="162" y="10" width="124" height="80" rx="10" fill="#141414" />
                  <text
                    x="224"
                    y="30"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="Inter, sans-serif"
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    Session Guard
                  </text>
                  <rect x="174" y="39" width="100" height="17" rx="8.5" fill="#262626" />
                  <text
                    x="224"
                    y="50.5"
                    textAnchor="middle"
                    fill="#A8B3FF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                  >
                    SHA-256 Digest
                  </text>
                  <rect x="174" y="62" width="100" height="17" rx="8.5" fill="#262626" />
                  <text
                    x="224"
                    y="73.5"
                    textAnchor="middle"
                    fill="#4ADE80"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                  >
                    X-CSRF-Token
                  </text>

                  <line
                    x1="286"
                    y1="32"
                    x2="314"
                    y2="28"
                    stroke="#3B4FE4"
                    strokeWidth="1.4"
                    markerEnd="url(#vb-arw-p2)"
                  />
                  <line
                    x1="286"
                    y1="68"
                    x2="314"
                    y2="72"
                    stroke="#3B4FE4"
                    strokeWidth="1.4"
                    markerEnd="url(#vb-arw-p2)"
                  />

                  <rect
                    x="320"
                    y="10"
                    width="126"
                    height="35"
                    rx="10"
                    fill="#ECFDF3"
                    stroke="#86EFAC"
                    strokeWidth="1.1"
                  />
                  <text
                    x="383"
                    y="25"
                    textAnchor="middle"
                    fill="#15803D"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    HttpOnly Customer
                  </text>
                  <text
                    x="383"
                    y="37"
                    textAnchor="middle"
                    fill="#166534"
                    fontFamily="Inter, sans-serif"
                    fontSize="7.8"
                  >
                    Storefront &amp; Account
                  </text>

                  <rect
                    x="320"
                    y="55"
                    width="126"
                    height="35"
                    rx="10"
                    fill="#EEF1FE"
                    stroke="#C7D2FE"
                    strokeWidth="1.1"
                  />
                  <text
                    x="383"
                    y="70"
                    textAnchor="middle"
                    fill="#3B4FE4"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    RequireStaff RBAC
                  </text>
                  <text
                    x="383"
                    y="82"
                    textAnchor="middle"
                    fill="#3730A3"
                    fontFamily="Inter, sans-serif"
                    fontSize="7.8"
                  >
                    Isolated Admin Scope
                  </text>
                </svg>
              </div>
            </div>
          </section>

          {/* BENTO ROW 2B: BOTTOM 3 PILLARS */}
          <section className="vb-pillars-bottom">
            <div className="vb-card">
              <div>
                <div className="vb-pillar-head">
                  <div>
                    <div className="vb-pillar-num">03 &middot; RELIABILITY</div>
                    <h3 className="vb-pillar-title">Idempotent Checkouts</h3>
                  </div>
                  <span className="vb-chip">Idempotency-Key</span>
                </div>
                <p className="vb-pillar-desc">
                  Every checkout request caches its SHA-256 payload hash &amp; response in{' '}
                  <span className="vb-code">idempotency_keys</span>, safely replaying{' '}
                  <span className="vb-code">201</span> on retries with zero duplicate orders.
                </p>
              </div>
              <div className="vb-viz-well">
                <svg
                  viewBox="0 0 304 86"
                  width="100%"
                  height="84"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Idempotent checkout replay shield"
                >
                  <rect
                    x="4"
                    y="6"
                    width="126"
                    height="32"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#DFDBD2"
                    strokeWidth="1.1"
                  />
                  <text
                    x="67"
                    y="20"
                    textAnchor="middle"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    Req #1 &middot; Key: k_9f2a
                  </text>
                  <text
                    x="67"
                    y="31"
                    textAnchor="middle"
                    fill="#73706A"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                  >
                    POST /checkouts
                  </text>
                  <line x1="130" y1="22" x2="158" y2="22" stroke="#16A34A" strokeWidth="1.5" />
                  <rect
                    x="158"
                    y="6"
                    width="142"
                    height="32"
                    rx="8"
                    fill="#ECFDF3"
                    stroke="#86EFAC"
                    strokeWidth="1.1"
                  />
                  <text
                    x="229"
                    y="20"
                    textAnchor="middle"
                    fill="#15803D"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    201 Created &bull; VY-2049
                  </text>
                  <text
                    x="229"
                    y="31"
                    textAnchor="middle"
                    fill="#166534"
                    fontFamily="Inter, sans-serif"
                    fontSize="7.5"
                  >
                    Commits &amp; caches receipt
                  </text>

                  <rect
                    x="4"
                    y="48"
                    width="126"
                    height="32"
                    rx="8"
                    fill="#EEF1FE"
                    stroke="#C7D2FE"
                    strokeWidth="1.1"
                    strokeDasharray="3 2"
                  />
                  <text
                    x="67"
                    y="62"
                    textAnchor="middle"
                    fill="#3B4FE4"
                    fontFamily="Inter, sans-serif"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    Retry #2 &middot; Same Key
                  </text>
                  <text
                    x="67"
                    y="73"
                    textAnchor="middle"
                    fill="#3B4FE4"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.2"
                  >
                    Network Retry / Flap
                  </text>
                  <line
                    x1="130"
                    y1="64"
                    x2="158"
                    y2="64"
                    stroke="#3B4FE4"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />
                  <rect x="158" y="48" width="142" height="32" rx="8" fill="#141414" />
                  <text
                    x="229"
                    y="62"
                    textAnchor="middle"
                    fill="#A8B3FF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    201 Safe Replay
                  </text>
                  <text
                    x="229"
                    y="73"
                    textAnchor="middle"
                    fill="#D8D4CC"
                    fontFamily="Inter, sans-serif"
                    fontSize="7.5"
                  >
                    Zero double charges
                  </text>
                </svg>
              </div>
            </div>

            <div className="vb-card">
              <div>
                <div className="vb-pillar-head">
                  <div>
                    <div className="vb-pillar-num">04 &middot; AUDITABILITY</div>
                    <h3 className="vb-pillar-title">Double-Entry Stock Ledger</h3>
                  </div>
                  <span className="vb-chip">Append-Only</span>
                </div>
                <p className="vb-pillar-desc">
                  Every sale, restock, manual edit, and cancellation appends an immutable row to{' '}
                  <span className="vb-code">inventory_movements</span> for full financial-grade
                  auditability.
                </p>
              </div>
              <div className="vb-viz-well">
                <svg
                  viewBox="0 0 304 86"
                  width="100%"
                  height="84"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Append-only inventory movements ledger"
                >
                  <rect
                    x="2"
                    y="2"
                    width="300"
                    height="82"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#DFDBD2"
                    strokeWidth="1"
                  />
                  <rect x="2" y="2" width="300" height="20" rx="8" fill="#141414" />
                  <rect x="2" y="14" width="300" height="8" fill="#141414" />
                  <text
                    x="12"
                    y="15"
                    fill="#F5F3EE"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.8"
                    fontWeight="600"
                  >
                    MOVEMENT_TYPE
                  </text>
                  <text
                    x="172"
                    y="15"
                    fill="#F5F3EE"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.8"
                    fontWeight="600"
                  >
                    DELTA
                  </text>
                  <text
                    x="292"
                    y="15"
                    textAnchor="end"
                    fill="#A8B3FF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.8"
                    fontWeight="600"
                  >
                    BAL
                  </text>

                  <text
                    x="12"
                    y="35"
                    fill="#141414"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                  >
                    initial_restock
                  </text>
                  <text
                    x="172"
                    y="35"
                    fill="#16A34A"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                    fontWeight="700"
                  >
                    +50
                  </text>
                  <text
                    x="292"
                    y="35"
                    textAnchor="end"
                    fill="#141414"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                  >
                    50
                  </text>
                  <line x1="10" y1="42" x2="294" y2="42" stroke="#F0EDE6" strokeWidth="1" />

                  <text
                    x="12"
                    y="55"
                    fill="#141414"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                  >
                    order_deduct (#VY-2048)
                  </text>
                  <text
                    x="172"
                    y="55"
                    fill="#E11D48"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                    fontWeight="700"
                  >
                    -2
                  </text>
                  <text
                    x="292"
                    y="55"
                    textAnchor="end"
                    fill="#141414"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                  >
                    48
                  </text>
                  <line x1="10" y1="62" x2="294" y2="62" stroke="#F0EDE6" strokeWidth="1" />

                  <text
                    x="12"
                    y="75"
                    fill="#141414"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                  >
                    manual_adjustment
                  </text>
                  <text
                    x="172"
                    y="75"
                    fill="#3B4FE4"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                    fontWeight="700"
                  >
                    +12
                  </text>
                  <text
                    x="292"
                    y="75"
                    textAnchor="end"
                    fill="#141414"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                    fontWeight="700"
                  >
                    60
                  </text>
                </svg>
              </div>
            </div>

            <div className="vb-card">
              <div>
                <div className="vb-pillar-head">
                  <div>
                    <div className="vb-pillar-num">05 &middot; OPERATIONS</div>
                    <h3 className="vb-pillar-title">Live Admin &amp; &#8984;K Search</h3>
                  </div>
                  <span className="vb-chip vb-chip-cobalt">Live Sync</span>
                </div>
                <p className="vb-pillar-desc">
                  Real-time KPI sparklines, one-click CSV exports,{' '}
                  <span className="vb-code">&#8984;K</span> command palette across
                  products/orders/customers, and live <span className="vb-code">store_settings</span>
                  .
                </p>
              </div>
              <div className="vb-viz-well">
                <svg
                  viewBox="0 0 304 86"
                  width="100%"
                  height="84"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Live Admin Portal and Cmd+K command search"
                >
                  <rect
                    x="2"
                    y="4"
                    width="154"
                    height="78"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#DFDBD2"
                    strokeWidth="1"
                  />
                  <text
                    x="12"
                    y="20"
                    fill="#73706A"
                    fontFamily="Inter, sans-serif"
                    fontSize="7.5"
                    fontWeight="600"
                  >
                    REVENUE &bull; CSV READY
                  </text>
                  <text
                    x="12"
                    y="35"
                    fill="#141414"
                    fontFamily="Inter, sans-serif"
                    fontSize="12"
                    fontWeight="800"
                  >
                    EGP 274,920
                  </text>
                  <polyline
                    points="12,70 36,62 60,65 84,51 108,54 130,41 146,35"
                    fill="none"
                    stroke="#3B4FE4"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <polygon
                    points="12,70 36,62 60,65 84,51 108,54 130,41 146,35 146,76 12,76"
                    fill="#3B4FE4"
                    fillOpacity="0.12"
                  />

                  <rect x="164" y="4" width="138" height="22" rx="8" fill="#141414" />
                  <text
                    x="233"
                    y="18"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.2"
                    fontWeight="600"
                  >
                    &#8984;K Command Palette
                  </text>

                  <rect
                    x="164"
                    y="32"
                    width="138"
                    height="22"
                    rx="8"
                    fill="#EEF1FE"
                    stroke="#C7D2FE"
                    strokeWidth="1"
                  />
                  <text
                    x="233"
                    y="46"
                    textAnchor="middle"
                    fill="#3B4FE4"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8"
                    fontWeight="700"
                  >
                    Live Alerts &amp; CSV
                  </text>

                  <rect
                    x="164"
                    y="60"
                    width="138"
                    height="22"
                    rx="8"
                    fill="#ECFDF3"
                    stroke="#86EFAC"
                    strokeWidth="1"
                  />
                  <text
                    x="233"
                    y="74"
                    textAnchor="middle"
                    fill="#15803D"
                    fontFamily="Inter, sans-serif"
                    fontSize="8.2"
                    fontWeight="700"
                  >
                    &#9679; Storefront Synced
                  </text>
                </svg>
              </div>
            </div>
          </section>

          {/* MINIMALIST OBSIDIAN FOOTER */}
          <footer className="vb-footer">
            <span className="vb-footer-brand">
              <span>VAYRO&reg;</span>
              <span style={{ color: '#73706A' }}>&mdash;</span>
              <span className="vb-footer-accent">Considered Essentials &bull; Built to Last</span>
            </span>
            <span>Graduation Project 2026 &bull; University Defense Presentation</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
