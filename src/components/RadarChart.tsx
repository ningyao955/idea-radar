"use client";

import React, { useMemo } from "react";

export interface RadarAxisItem {
  id: string;
  name: string;
  score: number;
}

interface RadarChartProps {
  items: RadarAxisItem[];
  activeIndex: number | null;
  onSelectIndex: (index: number | null) => void;
  showBaseline?: boolean;
  isPreview?: boolean;
}

const LEVELS = [20, 40, 60, 80, 100];
const CX = 240;
const CY = 195;
const MAX_R = 118;
const LABEL_R = 148;

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleRad: number,
): { x: number; y: number } {
  return {
    x: Number((cx + radius * Math.cos(angleRad)).toFixed(2)),
    y: Number((cy + radius * Math.sin(angleRad)).toFixed(2)),
  };
}

function getAxisAngle(index: number, total: number): number {
  return -Math.PI / 2 + (index * 2 * Math.PI) / total;
}

function scoreColorClass(score: number): string {
  if (score >= 80) return "fill-emerald-600 dark:fill-emerald-400";
  if (score >= 68) return "fill-[#4D7CFF] dark:fill-[#7FA6FF]";
  if (score >= 55) return "fill-amber-600 dark:fill-amber-400";
  return "fill-rose-600 dark:fill-rose-400";
}

export const RadarChart = React.memo(function RadarChart({
  items,
  activeIndex,
  onSelectIndex,
  showBaseline = true,
  isPreview = false,
}: RadarChartProps) {
  const count = items.length || 6;

  const geometry = useMemo(() => {
    const rings = LEVELS.map((level) => {
      const r = (MAX_R * level) / 100;
      const pts = Array.from({ length: count }, (_, i) => {
        const { x, y } = polarToCartesian(CX, CY, r, getAxisAngle(i, count));
        return `${x},${y}`;
      }).join(" ");
      return { level, points: pts };
    });

    const baselineR = (MAX_R * 70) / 100;
    const baselinePoints = Array.from({ length: count }, (_, i) => {
      const { x, y } = polarToCartesian(CX, CY, baselineR, getAxisAngle(i, count));
      return `${x},${y}`;
    }).join(" ");

    const axes = items.map((item, i) => {
      const angle = getAxisAngle(i, count);
      const outer = polarToCartesian(CX, CY, MAX_R, angle);
      const valR = (MAX_R * Math.max(8, Math.min(100, item.score))) / 100;
      const vertex = polarToCartesian(CX, CY, valR, angle);
      const labelPos = polarToCartesian(CX, CY, LABEL_R, angle);

      // Compute clean horizontal/vertical alignment for each of the 6 positions
      let textAnchor: "start" | "middle" | "end" = "middle";
      let offsetX = 0;
      let offsetY = 0;

      if (Math.cos(angle) > 0.25) {
        textAnchor = "start";
        offsetX = 4;
      } else if (Math.cos(angle) < -0.25) {
        textAnchor = "end";
        offsetX = -4;
      }

      if (Math.sin(angle) < -0.7) {
        offsetY = -6;
      } else if (Math.sin(angle) > 0.7) {
        offsetY = 12;
      }

      return {
        item,
        index: i,
        outer,
        vertex,
        labelX: Number((labelPos.x + offsetX).toFixed(2)),
        labelY: Number((labelPos.y + offsetY).toFixed(2)),
        textAnchor,
      };
    });

    const dataPoints = axes.map((a) => `${a.vertex.x},${a.vertex.y}`).join(" ");

    return { rings, baselinePoints, axes, dataPoints };
  }, [items, count]);

  return (
    <div className="relative w-full select-none">
      {/* Subtle tactile periwinkle-iris ambient glow behind the radar polygon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="h-48 w-48 rounded-full bg-gradient-to-tr from-[#5B8CFF]/22 via-[#7C6CF6]/18 to-sky-300/20 blur-3xl animate-radar-glow dark:from-[#5B8CFF]/20 dark:via-[#7C6CF6]/18 dark:to-cyan-400/10" />
      </div>

      <svg
        viewBox="0 0 480 390"
        className="relative z-10 mx-auto w-full max-w-[460px] overflow-visible"
        role="img"
        aria-label="六维产品点子雷达图"
      >
        <defs>
          <linearGradient id="radarPolyFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6EA8FF" stopOpacity={isPreview ? "0.22" : "0.42"} />
            <stop offset="55%" stopColor="#5B8CFF" stopOpacity={isPreview ? "0.16" : "0.32"} />
            <stop offset="100%" stopColor="#7C6CF6" stopOpacity={isPreview ? "0.22" : "0.38"} />
          </linearGradient>
          <linearGradient id="radarPolyStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5B8CFF" />
            <stop offset="100%" stopColor="#7C6CF6" />
          </linearGradient>
          <filter id="vertexSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#5B8CFF" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Concentric hexagonal grid rings */}
        {geometry.rings.map(({ level, points }) => (
          <polygon
            key={level}
            points={points}
            fill={level === 100 ? "rgba(248, 250, 252, 0.35)" : "none"}
            className={
              level === 100
                ? "stroke-slate-300/80 dark:fill-white/[0.015] dark:stroke-white/[0.12]"
                : "stroke-slate-200/85 dark:stroke-white/[0.08]"
            }
            strokeWidth={level === 100 ? 1.15 : 0.9}
          />
        ))}

        {/* Radial spoke axes */}
        {geometry.axes.map(({ index, outer }) => {
          const isActive = activeIndex === index;
          return (
            <line
              key={`axis-${index}`}
              x1={CX}
              y1={CY}
              x2={outer.x}
              y2={outer.y}
              className={
                isActive
                  ? "stroke-[#5B8CFF]/75 dark:stroke-[#7FA6FF]/80"
                  : "stroke-slate-200/90 dark:stroke-white/[0.08]"
              }
              strokeWidth={isActive ? 1.6 : 0.9}
              style={{ transition: "stroke 200ms ease, stroke-width 200ms ease" }}
            />
          );
        })}

        {/* Scale ring markers (40 / 60 / 80 / 100) */}
        {[40, 60, 80, 100].map((level) => {
          const y = CY - (MAX_R * level) / 100;
          return (
            <text
              key={`tick-${level}`}
              x={CX + 5}
              y={y + 3}
              className="fill-slate-400/85 text-[9px] font-medium tabular-nums dark:fill-slate-500"
            >
              {level}
            </text>
          );
        })}

        {/* 70-point healthy launch baseline */}
        {showBaseline ? (
          <polygon
            points={geometry.baselinePoints}
            fill="none"
            className="stroke-slate-400/70 dark:stroke-slate-500/60"
            strokeWidth={1.15}
            strokeDasharray="4 4"
          />
        ) : null}

        {/* Active data polygon */}
        <polygon
          points={geometry.dataPoints}
          fill="url(#radarPolyFill)"
          stroke="url(#radarPolyStroke)"
          strokeWidth={isPreview ? 1.75 : 2.35}
          strokeLinejoin="round"
          strokeDasharray={isPreview ? "5 4" : undefined}
          style={{
            transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />

        {/* Interactive vertices & axis labels */}
        {geometry.axes.map(({ item, index, vertex, labelX, labelY, textAnchor }) => {
          const isActive = activeIndex === index;
          return (
            <g
              key={item.id}
              className="cursor-pointer"
              onMouseEnter={() => onSelectIndex(index)}
              onClick={() => onSelectIndex(activeIndex === index ? null : index)}
            >
              {/* Invisible enlarged hit target on vertex */}
              <circle cx={vertex.x} cy={vertex.y} r={14} fill="transparent" />

              {/* Outer active halo */}
              {isActive ? (
                <circle
                  cx={vertex.x}
                  cy={vertex.y}
                  r={10}
                  fill="#5B8CFF"
                  fillOpacity={0.2}
                />
              ) : null}

              {/* Crisp tactile vertex node */}
              <circle
                cx={vertex.x}
                cy={vertex.y}
                r={isActive ? 5.6 : 4.2}
                fill={isActive ? "#121418" : "#FFFFFF"}
                stroke="#5B8CFF"
                strokeWidth={isActive ? 2.4 : 2.1}
                filter={isActive ? "url(#vertexSoftGlow)" : undefined}
                className="dark:fill-[#161922]"
                style={{ transition: "all 260ms cubic-bezier(0.22, 1, 0.36, 1)" }}
              />

              {/* Dimension label + score */}
              <g
                className="transition-opacity duration-200"
                style={{
                  opacity: activeIndex !== null && !isActive ? 0.58 : 1,
                }}
              >
                <text
                  x={labelX}
                  y={labelY - (isPreview ? 0 : 5)}
                  textAnchor={textAnchor}
                  className={
                    isActive
                      ? "fill-[#121418] text-[12.5px] font-semibold dark:fill-white"
                      : "fill-slate-700 text-[12px] font-medium dark:fill-slate-200"
                  }
                >
                  {item.name}
                </text>
                {!isPreview ? (
                  <text
                    x={labelX}
                    y={labelY + 12}
                    textAnchor={textAnchor}
                    className={`text-[11px] font-semibold tabular-nums ${scoreColorClass(item.score)}`}
                  >
                    {item.score} 分
                  </text>
                ) : null}
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
});
