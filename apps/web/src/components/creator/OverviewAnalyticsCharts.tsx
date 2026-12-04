'use client';

import { useLocale } from 'next-intl';
import React, { useEffect, useId, useMemo, useState } from 'react';

const STRINGS = {
  fr: {
    percentSep: '% ·',
  },
  ar: {
    percentSep: '% ·',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  color: string;
  emphasized?: boolean;
}

export interface AnimatedSteppedDonutChartProps {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  emptyLabel?: string;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeDonutSector(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  const clampedEnd = Math.min(endAngle, startAngle + 359.8);
  const startOuter = polarToCartesian(cx, cy, outerRadius, clampedEnd);
  const endOuter = polarToCartesian(cx, cy, outerRadius, startAngle);
  const startInner = polarToCartesian(cx, cy, innerRadius, clampedEnd);
  const endInner = polarToCartesian(cx, cy, innerRadius, startAngle);
  const largeArc = clampedEnd - startAngle <= 180 ? '0' : '1';

  return [
    'M',
    startOuter.x.toFixed(2),
    startOuter.y.toFixed(2),
    'A',
    outerRadius,
    outerRadius,
    0,
    largeArc,
    0,
    endOuter.x.toFixed(2),
    endOuter.y.toFixed(2),
    'L',
    endInner.x.toFixed(2),
    endInner.y.toFixed(2),
    'A',
    innerRadius,
    innerRadius,
    0,
    largeArc,
    1,
    startInner.x.toFixed(2),
    startInner.y.toFixed(2),
    'Z',
  ].join(' ');
}

function useEaseProgress(triggerKey: string, durationMs = 720): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();

    const step = (now: number) => {
      if (prefersReduced) {
        setProgress(1);
        return;
      }
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [triggerKey, durationMs]);

  return progress;
}

export const AnimatedSteppedDonutChart: React.FC<AnimatedSteppedDonutChartProps> = ({
  segments,
  centerValue,
  centerLabel,
  emptyLabel = 'Aucune donnée',
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const nonZeroSegments = useMemo(
    () => segments.filter((segment) => segment.value > 0),
    [segments]
  );
  const total = useMemo(
    () => nonZeroSegments.reduce((sum, segment) => sum + segment.value, 0),
    [nonZeroSegments]
  );

  const triggerKey = useMemo(
    () =>
      `${centerValue}:${nonZeroSegments.map((s) => `${s.id}=${s.value}`).join('|')}`,
    [centerValue, nonZeroSegments]
  );
  const progress = useEaseProgress(triggerKey, 760);

  const arcs = useMemo(() => {
    if (total <= 0) return [];
    const gapDeg = nonZeroSegments.length > 1 ? 2.2 : 0;
    const usableDeg = 360 - gapDeg * nonZeroSegments.length;
    let cursor = 0;

    return nonZeroSegments.map((segment, index) => {
      const fullSweep = (segment.value / total) * usableDeg;
      const animatedSweep = Math.max(0.6, fullSweep * progress);
      const startAngle = cursor;
      const endAngle = startAngle + animatedSweep;
      cursor += fullSweep + gapDeg;

      const isPrimary = segment.emphasized ?? index === 0;
      const isHovered = hoveredId === segment.id;
      const innerR = 56;
      const outerR = (isPrimary ? 88 : 80) + (isHovered ? 4 : 0);

      return {
        ...segment,
        percent: Math.round((segment.value / total) * 100),
        path: describeDonutSector(110, 110, innerR, outerR, startAngle, endAngle),
        isHovered,
      };
    });
  }, [hoveredId, nonZeroSegments, progress, total]);

  const activeSegment = arcs.find((arc) => arc.id === hoveredId) ?? null;

  return (
    <div className="relative flex items-center justify-center w-full py-1">
      <svg
        viewBox="0 0 220 220"
        role="img"
        aria-label={`${centerLabel}: ${centerValue}`}
        className="w-[184px] h-[184px] sm:w-[196px] sm:h-[196px] overflow-visible"
      >
        {/* Subtle inner base track */}
        <circle
          cx="110"
          cy="110"
          r="69"
          fill="none"
          stroke="#DBEAFE"
          strokeWidth="22"
          strokeOpacity="0.6"
        />

        {total <= 0 ? (
          <circle
            cx="110"
            cy="110"
            r="72"
            fill="none"
            stroke="#81C1D9"
            strokeOpacity="0.45"
            strokeWidth="18"
            strokeDasharray="6 6"
          />
        ) : (
          arcs.map((arc) => (
            <path
              key={arc.id}
              d={arc.path}
              fill={arc.color}
              opacity={hoveredId && !arc.isHovered ? 0.62 : 1}
              className="cursor-pointer transition-opacity duration-200"
              onMouseEnter={() => setHoveredId(arc.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => setHoveredId((prev) => (prev === arc.id ? null : arc.id))}
            />
          ))
        )}
      </svg>

      {/* Center Readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-10">
        <span className="text-xl sm:text-2xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy leading-tight">
          {total <= 0 ? '—' : activeSegment ? `${activeSegment.percent} %` : centerValue}
        </span>
        <span className="mt-0.5 text-[11px] font-semibold text-ink-muted max-w-[96px] truncate">
          {total <= 0 ? emptyLabel : activeSegment ? activeSegment.label : centerLabel}
        </span>
      </div>
    </div>
  );
};

export interface SplineSeriesPoint {
  id: string;
  xLabel: string;
  fullTitle: string;
  primaryValue: number;
  secondaryValue: number;
  calloutBadge?: string;
}

export interface AnimatedSplineAreaChartProps {
  points: SplineSeriesPoint[];
  primaryLabel: string;
  secondaryLabel: string;
  defaultActiveIndex?: number;
  emptyTitle: string;
  emptySubtitle: string;
}

interface Coord {
  x: number;
  y: number;
}

function buildSmoothSplinePaths(
  coords: Coord[],
  plotBottom: number,
  plotTop: number
): { linePath: string; areaPath: string } {
  if (coords.length === 0) return { linePath: '', areaPath: '' };
  if (coords.length === 1) {
    const p = coords[0];
    const linePath = `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const areaPath = `${linePath} L ${p.x.toFixed(1)} ${plotBottom.toFixed(1)} Z`;
    return { linePath, areaPath };
  }

  const clampY = (y: number) => Math.max(plotTop, Math.min(plotBottom, y));
  let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;

  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);

    linePath += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${plotBottom.toFixed(1)} L ${first.x.toFixed(1)} ${plotBottom.toFixed(1)} Z`;

  return { linePath, areaPath };
}

export const AnimatedSplineAreaChart: React.FC<AnimatedSplineAreaChartProps> = ({
  points,
  primaryLabel,
  secondaryLabel,
  defaultActiveIndex = 0,
  emptyTitle,
  emptySubtitle,
}) => {
  const ui = useUi();
  const uid = useId().replace(/:/g, '');
  const primaryGradId = `${uid}-azure-area`;
  const secondaryGradId = `${uid}-sky-area`;
  const clipId = `${uid}-reveal-clip`;

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartKey = useMemo(
    () => points.map((p) => `${p.id}:${p.primaryValue}-${p.secondaryValue}`).join('|'),
    [points]
  );
  const progress = useEaseProgress(chartKey, 860);

  const svgWidth = 580;
  const svgHeight = 236;
  const padLeft = 38;
  const padRight = 22;
  const padTop = 44;
  const padBottom = 34;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const plotBottom = padTop + plotHeight;

  const yTicks = [100, 75, 50, 25, 0];

  const coords = useMemo(() => {
    if (points.length === 0) return { primary: [], secondary: [] };
    const count = points.length;
    const getX = (idx: number) =>
      count === 1 ? padLeft + plotWidth / 2 : padLeft + (idx / (count - 1)) * plotWidth;
    const getY = (val: number) =>
      padTop + (1 - Math.max(0, Math.min(100, val)) / 100) * plotHeight;

    return {
      primary: points.map((pt, idx) => ({ x: getX(idx), y: getY(pt.primaryValue) })),
      secondary: points.map((pt, idx) => ({ x: getX(idx), y: getY(pt.secondaryValue) })),
    };
  }, [padLeft, padTop, plotHeight, plotWidth, points]);

  const primaryPaths = useMemo(
    () => buildSmoothSplinePaths(coords.primary, plotBottom, padTop),
    [coords.primary, padTop, plotBottom]
  );
  const secondaryPaths = useMemo(
    () => buildSmoothSplinePaths(coords.secondary, plotBottom, padTop),
    [coords.secondary, padTop, plotBottom]
  );

  if (points.length === 0) {
    return (
      <div className="p-[var(--space-5)] rounded-[var(--radius-sm)] bg-surface-secondary/50 text-center">
        <p className="text-sm font-semibold text-ink-primary">{emptyTitle}</p>
        <p className="mt-1 text-xs text-ink-muted">{emptySubtitle}</p>
      </div>
    );
  }

  const safeDefaultIdx = Math.max(0, Math.min(points.length - 1, defaultActiveIndex));
  const activeIdx = hoveredIdx !== null ? hoveredIdx : safeDefaultIdx;
  const activePoint = points[activeIdx];
  const activeCoord = coords.primary[activeIdx];

  const pillWidth = 118;
  const pillHeight = 36;
  const pillX = Math.max(
    padLeft,
    Math.min(svgWidth - padRight - pillWidth, activeCoord.x - pillWidth / 2)
  );
  const pillY = Math.max(4, activeCoord.y - pillHeight - 13);
  const pointerX = Math.max(pillX + 14, Math.min(pillX + pillWidth - 14, activeCoord.x));

  return (
    <div className="w-full min-w-0">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label={`${primaryLabel} et ${secondaryLabel}`}
        className="w-full h-auto overflow-visible select-none"
      >
        <defs>
          <linearGradient id={primaryGradId} x1="0" y1={padTop} x2="0" y2={plotBottom} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#81C1D9" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={secondaryGradId} x1="0" y1={padTop} x2="0" y2={plotBottom} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#81C1D9" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#DBEAFE" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <clipPath id={clipId}>
            <rect
              x={padLeft - 6}
              y={0}
              width={(plotWidth + 12) * progress}
              height={svgHeight}
            />
          </clipPath>
        </defs>

        {/* Horizontal dashed grid lines + Y-axis labels */}
        {yTicks.map((tick) => {
          const y = padTop + (1 - tick / 100) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-ink-muted text-[10px] font-mono tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Animated Spline Area & Strokes */}
        <g clipPath={`url(#${clipId})`}>
          {/* Secondary Area + Line */}
          <path d={secondaryPaths.areaPath} fill={`url(#${secondaryGradId})`} />
          <path
            d={secondaryPaths.linePath}
            fill="none"
            stroke="#142B4D"
            strokeOpacity="0.72"
            strokeWidth="1.9"
            strokeLinecap="round"
          />

          {/* Primary Area + Line */}
          <path d={primaryPaths.areaPath} fill={`url(#${primaryGradId})`} />
          <path
            d={primaryPaths.linePath}
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>

        {/* Active Vertical Hairline & Data Dots */}
        <line
          x1={activeCoord.x}
          y1={padTop}
          x2={activeCoord.x}
          y2={plotBottom}
          stroke="#2563EB"
          strokeOpacity={progress > 0.7 ? 0.28 : 0}
          strokeDasharray="3 3"
          strokeWidth="1.2"
          className="transition-opacity duration-200"
        />

        {points.map((pt, idx) => {
          const pCoord = coords.primary[idx];
          const sCoord = coords.secondary[idx];
          const isActive = idx === activeIdx;
          const visible = progress > 0.2 + (idx / Math.max(1, points.length)) * 0.6;

          return (
            <g key={pt.id}>
              <circle
                cx={sCoord.x}
                cy={sCoord.y}
                r={isActive ? 4 : 2.8}
                fill="#142B4D"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                opacity={visible ? (isActive ? 0.95 : 0.55) : 0}
                className="transition-all duration-200"
              />
              <circle
                cx={pCoord.x}
                cy={pCoord.y}
                r={isActive ? 5.5 : 3.4}
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth="2"
                opacity={visible ? 1 : 0}
                className="transition-all duration-200"
              />
              {/* X-axis label */}
              <text
                x={pCoord.x}
                y={plotBottom + 18}
                textAnchor="middle"
                className={
                  isActive
                    ? 'fill-brand-navy text-[10.5px] font-bold'
                    : 'fill-ink-muted text-[10px] font-medium'
                }
              >
                {pt.xLabel}
              </text>

              {/* Transparent wide hit area for smooth hover/tap */}
              <rect
                x={pCoord.x - Math.max(18, plotWidth / Math.max(2, points.length) / 2)}
                y={padTop - 10}
                width={Math.max(36, plotWidth / Math.max(1, points.length))}
                height={plotHeight + 36}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(idx)}
              />
            </g>
          );
        })}

        {/* Floating Navy Pill Callout (Animated Fade-in) */}
        <g
          opacity={progress > 0.72 ? 1 : 0}
          className="pointer-events-none transition-opacity duration-300"
        >
          <rect
            x={pillX}
            y={pillY}
            width={pillWidth}
            height={pillHeight}
            rx="9"
            fill="#142B4D"
          />
          <polygon
            points={`${pointerX - 5},${pillY + pillHeight - 0.5} ${pointerX + 5},${pillY + pillHeight - 0.5} ${pointerX},${pillY + pillHeight + 5.5}`}
            fill="#142B4D"
          />
          <text
            x={pillX + pillWidth / 2}
            y={pillY + 15.5}
            textAnchor="middle"
            className="fill-white text-[11px] font-extrabold font-mono tabular-nums"
          >
            {activePoint.primaryValue} {ui.percentSep} {activePoint.xLabel}
          </text>
          <text
            x={pillX + pillWidth / 2}
            y={pillY + 28.5}
            textAnchor="middle"
            className="fill-[#DBEAFE] text-[9.5px] font-medium"
          >
            {activePoint.calloutBadge
              ? activePoint.calloutBadge
              : activePoint.fullTitle.length > 18
                ? `${activePoint.fullTitle.slice(0, 17)}…`
                : activePoint.fullTitle}
          </text>
        </g>
      </svg>

      {/* Legend */}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink-primary">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-azure" aria-hidden="true" />
            {primaryLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-navy/80" aria-hidden="true" />
            {secondaryLabel}
          </span>
        </div>
        <span className="text-[11px] text-ink-muted truncate max-w-full">
          {activePoint.fullTitle}
        </span>
      </div>
    </div>
  );
};
