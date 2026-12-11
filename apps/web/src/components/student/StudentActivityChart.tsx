'use client';

import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui';
import type { StudentActivityDay } from '@/lib/api';

interface StudentActivityChartProps {
  activity: StudentActivityDay[];
  locale: string;
  className?: string;
}

interface ChartPoint {
  x: number;
  y: number;
}

const CHART_WIDTH = 700;
const CHART_HEIGHT = 170;
const CHART_TOP = 64;
const CHART_BOTTOM = 142;
const CHART_LEFT = 18;
const CHART_RIGHT = CHART_WIDTH - CHART_LEFT;
const CURVE_COLOR = '#2563EB';
const TOOLTIP_COLOR = '#81C1D9';

const formatDuration = (seconds: number, locale: string): string => {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (locale === 'ar') {
    return hours > 0 ? `${hours} س ${minutes} د` : `${minutes} دقيقة`;
  }
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
};

const formatDate = (
  date: string,
  locale: string,
  options: Intl.DateTimeFormatOptions
): string =>
  new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-FR', options).format(
    new Date(`${date}T12:00:00`)
  );

function createSmoothPath(points: ChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;

  let path = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)]!;
    const current = points[index]!;
    const next = points[index + 1]!;
    const following = points[Math.min(points.length - 1, index + 2)]!;
    const controlOne = {
      x: current.x + (next.x - previous.x) / 6,
      y: current.y + (next.y - previous.y) / 6,
    };
    const controlTwo = {
      x: next.x - (following.x - current.x) / 6,
      y: next.y - (following.y - current.y) / 6,
    };
    path += ` C ${controlOne.x} ${controlOne.y}, ${controlTwo.x} ${controlTwo.y}, ${next.x} ${next.y}`;
  }
  return path;
}

export const StudentActivityChart: React.FC<StudentActivityChartProps> = ({
  activity,
  locale,
  className = '',
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isCurveDrawn, setIsCurveDrawn] = useState(false);

  const totalSeconds = activity.reduce((total, day) => total + day.activeSeconds, 0);
  const maxSeconds = Math.max(1, ...activity.map((day) => day.activeSeconds));
  const points = activity.map((day, index) => ({
    x:
      activity.length <= 1
        ? CHART_WIDTH / 2
        : CHART_LEFT +
          ((CHART_RIGHT - CHART_LEFT) * index) / (activity.length - 1),
    y:
      CHART_BOTTOM -
      (day.activeSeconds / maxSeconds) * (CHART_BOTTOM - CHART_TOP),
  }));
  const linePath = createSmoothPath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1]!.x} ${CHART_BOTTOM} L ${points[0]!.x} ${CHART_BOTTOM} Z`
      : '';
  const activeIndex =
    selectedIndex === null
      ? Math.max(0, activity.length - 1)
      : Math.min(selectedIndex, Math.max(0, activity.length - 1));
  const activePoint = points[activeIndex];
  const activeDay = activity[activeIndex];
  const tooltipY = activePoint?.y ?? 0;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsCurveDrawn(true));
    return () => window.cancelAnimationFrame(frame);
  }, [linePath]);

  return (
    <Card
      variant="default"
      padding="none"
      className={`flex min-h-[210px] min-w-0 flex-1 flex-col overflow-hidden rounded-[var(--radius-xl)] p-4 shadow-[var(--shadow-soft)] sm:p-5 ${className}`}
    >
      <div className="mb-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-ink-primary sm:text-base">
            {locale === 'ar' ? 'نشاطك على المنصة' : 'Activité sur la plateforme'}
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-ink-secondary">
            {formatDuration(totalSeconds, locale)}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-surface-secondary px-3 py-1.5 text-[10px] font-semibold text-ink-secondary sm:text-xs">
          {locale === 'ar' ? 'آخر 7 أيام' : '7 derniers jours'}
        </span>
      </div>

      <div className="relative min-h-[112px] flex-1">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          preserveAspectRatio="none"
          role="group"
          aria-label={
            locale === 'ar'
              ? 'مخطط وقت النشاط اليومي'
              : 'Courbe du temps d’activité quotidien'
          }
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="student-activity-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={CURVE_COLOR} stopOpacity="0.2" />
              <stop offset="100%" stopColor={CURVE_COLOR} stopOpacity="0" />
            </linearGradient>
          </defs>
          {areaPath && <path d={areaPath} fill="url(#student-activity-fill)" />}
          {linePath && (
            <path
              d={linePath}
              pathLength={1000}
              fill="none"
              stroke={CURVE_COLOR}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="4"
              strokeDasharray="1000"
              strokeDashoffset={isCurveDrawn ? 0 : 1000}
              className="transition-[stroke-dashoffset] duration-[1200ms] ease-out motion-reduce:transition-none"
            />
          )}

          {points.map((point, index) => {
            const day = activity[index]!;
            const isSelected = index === activeIndex;
            const label = `${formatDate(day.date, locale, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })} · ${formatDuration(day.activeSeconds, locale)}`;

            return (
              <circle
                key={day.date}
                cx={point.x}
                cy={point.y}
                r={isSelected ? 7 : 4}
                fill={isSelected ? 'white' : CURVE_COLOR}
                stroke={CURVE_COLOR}
                strokeWidth={isSelected ? 4 : 0}
                role="button"
                tabIndex={0}
                aria-label={label}
                onMouseEnter={() => setSelectedIndex(index)}
                onFocus={() => setSelectedIndex(index)}
                onClick={() => setSelectedIndex(index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setSelectedIndex(index);
                  }
                }}
                className="cursor-pointer outline-none focus-visible:stroke-brand-navy"
              />
            );
          })}
        </svg>
        {activePoint && activeDay && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-2xl px-4 py-2 text-center text-xs leading-tight text-white shadow-[var(--shadow-soft)]"
            style={{
              left: `clamp(72px, ${(activePoint.x / CHART_WIDTH) * 100}%, calc(100% - 72px))`,
              top: `${(tooltipY / CHART_HEIGHT) * 100}%`,
              backgroundColor: TOOLTIP_COLOR,
              textShadow: '0 1px 2px rgb(20 43 77 / 65%)',
            }}
          >
            <span className="block font-semibold">
              {formatDate(activeDay.date, locale, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </span>
            <span className="block font-bold">
              {formatDuration(activeDay.activeSeconds, locale)}
            </span>
            <span
              className="absolute left-1/2 top-full -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent"
              style={{ borderTopColor: TOOLTIP_COLOR }}
            />
          </div>
        )}
      </div>

      <div
        className="mt-1 grid grid-cols-7 text-center text-[10px] font-medium text-ink-muted sm:text-xs"
        aria-hidden="true"
      >
        {activity.map((day) => (
          <span key={day.date}>
            {formatDate(day.date, locale, { weekday: 'short' })}
          </span>
        ))}
      </div>
    </Card>
  );
};
