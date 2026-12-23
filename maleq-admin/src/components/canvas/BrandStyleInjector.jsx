import { FONT_OPTIONS, sanitizeBrandTokens } from '../../config/canvasDefaults';

export default function BrandStyleInjector({ brandTokens, className = '', style = {}, children }) {
  const t = sanitizeBrandTokens(brandTokens);
  const headingFont = FONT_OPTIONS[t.fontHeading]?.stack || FONT_OPTIONS.serif.stack;
  const bodyFont = FONT_OPTIONS[t.fontBody]?.stack || FONT_OPTIONS.sans.stack;

  const cssVars = {
    '--ground': t.bg,
    '--card': t.surface,
    '--ink': t.ink,
    '--text': t.ink,
    '--muted': t.muted,
    '--accent': t.accent,
    '--accent-text': t.accentText,
    '--header-bg': t.headerBg,
    '--header-ink': t.headerInk,
    '--r': `${Number(t.radius) || 0}px`,
    '--serif': headingFont,
    '--ui': bodyFont,
    '--canvas-max-w': `${Number(t.maxWidth) || 1200}px`,
    '--canvas-sec-py': `${Number(t.sectionGap) || 56}px`,
    backgroundColor: t.bg,
    color: t.ink,
    fontFamily: bodyFont,
    ...style
  };

  return (
    <div className={className} style={cssVars}>
      {children}
    </div>
  );
}
