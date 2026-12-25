import React, { useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Maximize2, Move, ZoomIn, ZoomOut } from 'lucide-react';
import { formatDecimal } from '../math/fraction';
import { QuadraticSolution } from '../math/solver';

interface ParabolaGraphProps {
  solution: QuadraticSolution;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

interface ViewBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

const SVG_W = 680;
const SVG_H = 440;
const PAD = 40;

function computeAutoBounds(solution: QuadraticSolution): ViewBounds {
  if (solution.status === 'linear') {
    const rx = solution.roots[0]?.numeric ?? 0;
    const cy = solution.yIntercept?.yNum ?? 0;
    const span = Math.max(6, Math.abs(rx) * 1.8, Math.abs(cy) * 1.6);
    const halfX = Math.min(Math.max(span, 6), 50);
    const halfY = halfX * (SVG_H / SVG_W);
    return {
      xMin: rx / 2 - halfX,
      xMax: rx / 2 + halfX,
      yMin: cy / 2 - halfY,
      yMax: cy / 2 + halfY,
    };
  }

  if (solution.status !== 'quadratic' || !solution.vertex) {
    return { xMin: -6, xMax: 6, yMin: -4, yMax: 6 };
  }

  const vx = solution.vertex.xNum;
  const vy = solution.vertex.yNum;
  const cy = solution.yIntercept?.yNum ?? 0;

  const xs: number[] = [vx, 0];
  const ys: number[] = [vy, 0, cy];

  for (const r of solution.roots) {
    xs.push(r.numeric);
    ys.push(0);
  }

  // Also include symmetric point of y-intercept
  xs.push(2 * vx);

  const minXRaw = Math.min(...xs);
  const maxXRaw = Math.max(...xs);
  const minYRaw = Math.min(...ys);
  const maxYRaw = Math.max(...ys);

  const rawXSpan = maxXRaw - minXRaw;
  const xHalf = Math.max(4.5, rawXSpan * 0.72 + 2);
  const xCenter = (minXRaw + maxXRaw) / 2;

  const xMin = xCenter - xHalf;
  const xMax = xCenter + xHalf;

  // Compute y range that comfortably shows vertex, roots, and curve arms
  const sampleLeftY =
    solution.aNum * (vx - xHalf * 0.7) ** 2 +
    solution.bNum * (vx - xHalf * 0.7) +
    solution.cNum;

  let yLow = Math.min(minYRaw, vy);
  let yHigh = Math.max(maxYRaw, vy);

  // Pull a bit of the parabola arm into view without letting huge 'a' squash everything
  const maxArmStretch = Math.max(10, Math.abs(yHigh - yLow) * 2.2);
  const clampedArmY = Math.max(
    vy - maxArmStretch,
    Math.min(vy + maxArmStretch, sampleLeftY)
  );
  yLow = Math.min(yLow, clampedArmY);
  yHigh = Math.max(yHigh, clampedArmY);

  const ySpan = Math.max(6, yHigh - yLow);
  const yPad = ySpan * 0.2;

  return {
    xMin,
    xMax,
    yMin: yLow - yPad,
    yMax: yHigh + yPad,
  };
}

function niceStep(range: number, targetTicks: number): number {
  const rough = range / Math.max(targetTicks, 2);
  if (!Number.isFinite(rough) || rough <= 0) return 1;
  const exp = Math.floor(Math.log10(rough));
  const base = Math.pow(10, exp);
  const frac = rough / base;
  if (frac <= 1.2) return base;
  if (frac <= 2.5) return 2 * base;
  if (frac <= 5.5) return 5 * base;
  return 10 * base;
}

export const ParabolaGraph: React.FC<ParabolaGraphProps> = ({ solution, svgRef }) => {
  const internalRef = useRef<SVGSVGElement | null>(null);
  const activeSvgRef = svgRef ?? internalRef;

  const autoBounds = useMemo(() => computeAutoBounds(solution), [solution]);
  const [panZoom, setPanZoom] = useState<{
    key: string;
    bounds: ViewBounds;
  } | null>(null);

  const solutionKey = `${solution.status}:${solution.aNum}:${solution.bNum}:${solution.cNum}`;
  const bounds: ViewBounds =
    panZoom && panZoom.key === solutionKey ? panZoom.bounds : autoBounds;

  const [showVertex, setShowVertex] = useState(true);
  const [showAxis, setShowAxis] = useState(true);
  const [showRoots, setShowRoots] = useState(true);
  const [showYIntercept, setShowYIntercept] = useState(true);

  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const [dragStart, setDragStart] = useState<{
    clientX: number;
    clientY: number;
    startBounds: ViewBounds;
  } | null>(null);

  const plotW = SVG_W - PAD * 2;
  const plotH = SVG_H - PAD * 2;

  const toSvgX = (x: number) =>
    PAD + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotW;
  const toSvgY = (y: number) =>
    SVG_H - PAD - ((y - bounds.yMin) / (bounds.yMax - bounds.yMin)) * plotH;

  const toMathX = (sx: number) =>
    bounds.xMin + ((sx - PAD) / plotW) * (bounds.xMax - bounds.xMin);

  const evalY = (x: number) =>
    solution.aNum * x * x + solution.bNum * x + solution.cNum;

  const handleZoom = (factor: number) => {
    const cx = (bounds.xMin + bounds.xMax) / 2;
    const cy = (bounds.yMin + bounds.yMax) / 2;
    const halfX = ((bounds.xMax - bounds.xMin) / 2) * factor;
    const halfY = ((bounds.yMax - bounds.yMin) / 2) * factor;
    if (halfX < 0.4 || halfX > 400) return;
    setPanZoom({
      key: solutionKey,
      bounds: {
        xMin: cx - halfX,
        xMax: cx + halfX,
        yMin: cy - halfY,
        yMax: cy + halfY,
      },
    });
  };

  const handleResetView = () => {
    setPanZoom(null);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragStart({
      clientX: e.clientX,
      clientY: e.clientY,
      startBounds: bounds,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = activeSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    if (dragStart) {
      const dxPx = e.clientX - dragStart.clientX;
      const dyPx = e.clientY - dragStart.clientY;
      const scaleX = (dragStart.startBounds.xMax - dragStart.startBounds.xMin) / ((plotW / SVG_W) * rect.width);
      const scaleY = (dragStart.startBounds.yMax - dragStart.startBounds.yMin) / ((plotH / SVG_H) * rect.height);
      const dxMath = -dxPx * scaleX;
      const dyMath = dyPx * scaleY;
      setPanZoom({
        key: solutionKey,
        bounds: {
          xMin: dragStart.startBounds.xMin + dxMath,
          xMax: dragStart.startBounds.xMax + dxMath,
          yMin: dragStart.startBounds.yMin + dyMath,
          yMax: dragStart.startBounds.yMax + dyMath,
        },
      });
      return;
    }

    if (solution.status !== 'quadratic' && solution.status !== 'linear') {
      return;
    }
    const relX = ((e.clientX - rect.left) / rect.width) * SVG_W;
    if (relX < PAD || relX > SVG_W - PAD) {
      setHoverPoint(null);
      return;
    }
    const mx = toMathX(relX);
    const my = evalY(mx);
    setHoverPoint({ x: mx, y: my });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragStart) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragStart(null);
    }
  };

  // Grid & Ticks
  const xStep = niceStep(bounds.xMax - bounds.xMin, 9);
  const yStep = niceStep(bounds.yMax - bounds.yMin, 7);

  const xTicks: number[] = [];
  const xStart = Math.ceil(bounds.xMin / xStep) * xStep;
  for (let x = xStart; x <= bounds.xMax + xStep * 0.01; x += xStep) {
    const clean = Math.abs(x) < xStep * 1e-6 ? 0 : Number(x.toFixed(6));
    xTicks.push(clean);
  }

  const yTicks: number[] = [];
  const yStart = Math.ceil(bounds.yMin / yStep) * yStep;
  for (let y = yStart; y <= bounds.yMax + yStep * 0.01; y += yStep) {
    const clean = Math.abs(y) < yStep * 1e-6 ? 0 : Number(y.toFixed(6));
    yTicks.push(clean);
  }

  // Build curve polyline
  const curvePath = useMemo(() => {
    if (solution.status !== 'quadratic' && solution.status !== 'linear') return '';
    const samples = 240;
    const dx = (bounds.xMax - bounds.xMin) / samples;
    const pts: string[] = [];
    const yMargin = (bounds.yMax - bounds.yMin) * 1.5;

    let penDown = false;
    for (let i = 0; i <= samples; i++) {
      const mx = bounds.xMin + i * dx;
      const my = solution.aNum * mx * mx + solution.bNum * mx + solution.cNum;
      if (my < bounds.yMin - yMargin || my > bounds.yMax + yMargin) {
        penDown = false;
        continue;
      }
      const sx = toSvgX(mx);
      const sy = toSvgY(my);
      pts.push(`${penDown ? 'L' : 'M'}${sx.toFixed(2)},${sy.toFixed(2)}`);
      penDown = true;
    }
    return pts.join(' ');
  }, [solution, bounds]);

  const xAxisY = toSvgY(0);
  const yAxisX = toSvgX(0);
  const xAxisVisible = xAxisY >= PAD && xAxisY <= SVG_H - PAD;
  const yAxisVisible = yAxisX >= PAD && yAxisX <= SVG_W - PAD;

  // Clamp axis label positions inside frame if axes scroll off screen
  const xTickLabelY = xAxisVisible
    ? Math.min(Math.max(xAxisY + 16, PAD + 14), SVG_H - PAD + 16)
    : SVG_H - PAD + 16;
  const yTickLabelX = yAxisVisible
    ? Math.min(Math.max(yAxisX - 8, PAD + 26), SVG_W - PAD - 6)
    : PAD - 6;

  const isPlottable = solution.status === 'quadratic' || solution.status === 'linear';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden print-card print-break-avoid">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Γραφική Παράσταση {solution.status === 'linear' ? 'Ευθείας' : 'Παραβολής'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
            {isPlottable ? `y = ${solution.canonicalEquation.replace(' = 0', '')}` : 'Περιμένει έγκυρη εξίσωση'}
          </p>
        </div>

        {/* Zoom & Pan controls */}
        <div className="flex items-center gap-1.5 no-print">
          <button
            type="button"
            onClick={() => handleZoom(0.75)}
            title="Μεγέθυνση"
            aria-label="Μεγέθυνση γραφήματος"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.35)}
            title="Σμίκρυνση"
            aria-label="Σμίκρυνση γραφήματος"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            title="Επαναφορά κάδρου"
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Κεντράρισμα
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="relative bg-white p-2 sm:p-3">
        <svg
          ref={activeSvgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-auto block select-none rounded-xl bg-white border border-slate-100 ${
            dragStart ? 'cursor-grabbing' : 'cursor-crosshair'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            setHoverPoint(null);
            setDragStart(null);
          }}
          role="img"
          aria-label={`Γραφική παράσταση για την εξίσωση ${solution.canonicalEquation}`}
        >
          <defs>
            <clipPath id="parabola-plot-clip">
              <rect x={PAD} y={PAD} width={plotW} height={plotH} rx="6" />
            </clipPath>
          </defs>

          {/* Plot Background */}
          <rect x={PAD} y={PAD} width={plotW} height={plotH} fill="#FAFBFD" rx="6" />

          {/* Grid Lines */}
          <g clipPath="url(#parabola-plot-clip)">
            {xTicks.map((x) => {
              const sx = toSvgX(x);
              return (
                <line
                  key={`gx-${x}`}
                  x1={sx}
                  y1={PAD}
                  x2={sx}
                  y2={SVG_H - PAD}
                  stroke={x === 0 ? '#94A3B8' : '#E2E8F0'}
                  strokeWidth={x === 0 ? 1.5 : 1}
                />
              );
            })}
            {yTicks.map((y) => {
              const sy = toSvgY(y);
              return (
                <line
                  key={`gy-${y}`}
                  x1={PAD}
                  y1={sy}
                  x2={SVG_W - PAD}
                  y2={sy}
                  stroke={y === 0 ? '#94A3B8' : '#E2E8F0'}
                  strokeWidth={y === 0 ? 1.5 : 1}
                />
              );
            })}

            {/* Coordinate Axes */}
            {xAxisVisible && (
              <line
                x1={PAD}
                y1={xAxisY}
                x2={SVG_W - PAD}
                y2={xAxisY}
                stroke="#334155"
                strokeWidth="1.75"
              />
            )}
            {yAxisVisible && (
              <line
                x1={yAxisX}
                y1={PAD}
                x2={yAxisX}
                y2={SVG_H - PAD}
                stroke="#334155"
                strokeWidth="1.75"
              />
            )}

            {/* Axis of Symmetry */}
            {solution.status === 'quadratic' &&
              showAxis &&
              solution.axisOfSymmetry && (
                <g>
                  <line
                    x1={toSvgX(solution.axisOfSymmetry.xNum)}
                    y1={PAD}
                    x2={toSvgX(solution.axisOfSymmetry.xNum)}
                    y2={SVG_H - PAD}
                    stroke="#D97706"
                    strokeWidth="2"
                    strokeDasharray="7 5"
                  />
                </g>
              )}

            {/* Main Parabola / Line Curve */}
            {isPlottable && curvePath && (
              <path
                d={curvePath}
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Hover Tracer */}
            {isPlottable &&
              hoverPoint &&
              toSvgY(hoverPoint.y) >= PAD - 2 &&
              toSvgY(hoverPoint.y) <= SVG_H - PAD + 2 && (
                <g pointerEvents="none">
                  {xAxisVisible && (
                    <line
                      x1={toSvgX(hoverPoint.x)}
                      y1={toSvgY(hoverPoint.y)}
                      x2={toSvgX(hoverPoint.x)}
                      y2={xAxisY}
                      stroke="#64748B"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}
                  {yAxisVisible && (
                    <line
                      x1={toSvgX(hoverPoint.x)}
                      y1={toSvgY(hoverPoint.y)}
                      x2={yAxisX}
                      y2={toSvgY(hoverPoint.y)}
                      stroke="#64748B"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={toSvgX(hoverPoint.x)}
                    cy={toSvgY(hoverPoint.y)}
                    r="5.5"
                    fill="#2563EB"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </g>
              )}

            {/* Y-Intercept Marker */}
            {isPlottable && showYIntercept && solution.yIntercept && (
              <g>
                <rect
                  x={toSvgX(0) - 4.5}
                  y={toSvgY(solution.yIntercept.yNum) - 4.5}
                  width="9"
                  height="9"
                  rx="2"
                  fill="#4F46E5"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* Roots Markers */}
            {isPlottable &&
              showRoots &&
              solution.roots.map((root, idx) => {
                const rx = toSvgX(root.numeric);
                const ry = toSvgY(0);
                return (
                  <g key={`root-${idx}`}>
                    <circle
                      cx={rx}
                      cy={ry}
                      r="6.5"
                      fill="#059669"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                  </g>
                );
              })}

            {/* Vertex Marker (Diamond shape for color-blind clarity) */}
            {solution.status === 'quadratic' &&
              showVertex &&
              solution.vertex && (
                <g
                  transform={`translate(${toSvgX(solution.vertex.xNum)}, ${toSvgY(
                    solution.vertex.yNum
                  )})`}
                >
                  <polygon
                    points="0,-8 8,0 0,8 -8,0"
                    fill="#D97706"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                  />
                </g>
              )}
          </g>

          {/* Plot Border */}
          <rect
            x={PAD}
            y={PAD}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1"
            rx="6"
          />

          {/* Axis Labels x and y */}
          {xAxisVisible && (
            <text
              x={SVG_W - PAD + 14}
              y={xAxisY + 4}
              fontSize="13"
              fontWeight="600"
              fontStyle="italic"
              fill="#1E293B"
              fontFamily="Lora, Georgia, serif"
            >
              x
            </text>
          )}
          {yAxisVisible && (
            <text
              x={yAxisX}
              y={PAD - 12}
              textAnchor="middle"
              fontSize="13"
              fontWeight="600"
              fontStyle="italic"
              fill="#1E293B"
              fontFamily="Lora, Georgia, serif"
            >
              y
            </text>
          )}

          {/* Tick Numbers */}
          <g fontSize="11" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
            {xTicks.map((x) => {
              if (x === 0 && xAxisVisible && yAxisVisible) return null;
              const sx = toSvgX(x);
              if (sx < PAD + 12 || sx > SVG_W - PAD - 12) return null;
              return (
                <text key={`tx-${x}`} x={sx} y={xTickLabelY} textAnchor="middle">
                  {formatDecimal(x, 2)}
                </text>
              );
            })}
            {yTicks.map((y) => {
              if (y === 0 && xAxisVisible && yAxisVisible) return null;
              const sy = toSvgY(y);
              if (sy < PAD + 10 || sy > SVG_H - PAD - 10) return null;
              return (
                <text key={`ty-${y}`} x={yTickLabelX} y={sy + 3.5} textAnchor="end">
                  {formatDecimal(y, 2)}
                </text>
              );
            })}
            {xAxisVisible && yAxisVisible && (
              <text x={yAxisX - 6} y={xAxisY + 14} textAnchor="end" fontWeight="600">
                0
              </text>
            )}
          </g>

          {/* Clean Callout Labels inside SVG (so they also appear in printed/exported SVGs!) */}
          {solution.status === 'quadratic' &&
            showAxis &&
            solution.axisOfSymmetry &&
            toSvgX(solution.axisOfSymmetry.xNum) > PAD + 20 &&
            toSvgX(solution.axisOfSymmetry.xNum) < SVG_W - PAD - 20 && (
              <g pointerEvents="none">
                <rect
                  x={Math.min(
                    Math.max(toSvgX(solution.axisOfSymmetry.xNum) + 6, PAD + 6),
                    SVG_W - PAD - 116
                  )}
                  y={PAD + 8}
                  width="110"
                  height="22"
                  rx="4"
                  fill="#FFFBEB"
                  stroke="#FCD34D"
                  strokeWidth="1"
                />
                <text
                  x={
                    Math.min(
                      Math.max(toSvgX(solution.axisOfSymmetry.xNum) + 6, PAD + 6),
                      SVG_W - PAD - 116
                    ) + 55
                  }
                  y={PAD + 23}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#92400E"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Άξονας x = {solution.axisOfSymmetry.xText}
                </text>
              </g>
            )}

          {solution.status === 'quadratic' &&
            showVertex &&
            solution.vertex &&
            toSvgX(solution.vertex.xNum) >= PAD &&
            toSvgX(solution.vertex.xNum) <= SVG_W - PAD &&
            toSvgY(solution.vertex.yNum) >= PAD &&
            toSvgY(solution.vertex.yNum) <= SVG_H - PAD && (
              <g pointerEvents="none">
                {(() => {
                  const vx = toSvgX(solution.vertex!.xNum);
                  const vy = toSvgY(solution.vertex!.yNum);
                  const label = `K(${solution.vertex!.xText}, ${solution.vertex!.yText})`;
                  const boxW = Math.max(76, label.length * 7.2 + 16);
                  const placeBelow = solution.opensUpward;
                  const ly = placeBelow
                    ? Math.min(vy + 14, SVG_H - PAD - 26)
                    : Math.max(vy - 34, PAD + 8);
                  const lx = Math.min(Math.max(vx - boxW / 2, PAD + 6), SVG_W - PAD - boxW - 6);
                  return (
                    <>
                      <rect
                        x={lx}
                        y={ly}
                        width={boxW}
                        height="22"
                        rx="4"
                        fill="#FFFFFF"
                        fillOpacity="0.95"
                        stroke="#D97706"
                        strokeWidth="1.2"
                      />
                      <text
                        x={lx + boxW / 2}
                        y={ly + 14.5}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#92400E"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {label}
                      </text>
                    </>
                  );
                })()}
              </g>
            )}

          {isPlottable &&
            showRoots &&
            solution.roots.map((root, idx) => {
              const rx = toSvgX(root.numeric);
              const ry = toSvgY(0);
              if (rx < PAD || rx > SVG_W - PAD || ry < PAD || ry > SVG_H - PAD) return null;
              const label = `${root.label} = ${root.exact}`;
              const boxW = Math.max(58, label.length * 6.8 + 14);
              const offsetY = idx === 0 ? -32 : -32;
              const lx = Math.min(
                Math.max(rx - boxW / 2, PAD + 6),
                SVG_W - PAD - boxW - 6
              );
              const ly = Math.max(ry + offsetY, PAD + 34);
              return (
                <g key={`root-lbl-${idx}`} pointerEvents="none">
                  <rect
                    x={lx}
                    y={ly}
                    width={boxW}
                    height="21"
                    rx="4"
                    fill="#ECFDF5"
                    fillOpacity="0.96"
                    stroke="#059669"
                    strokeWidth="1.1"
                  />
                  <text
                    x={lx + boxW / 2}
                    y={ly + 14}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#065F46"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

          {/* Message on Graph if Δ < 0 */}
          {solution.status === 'quadratic' && solution.discriminantSign === 'negative' && (
            <g pointerEvents="none">
              <rect
                x={PAD + 10}
                y={SVG_H - PAD - 32}
                width="268"
                height="24"
                rx="4"
                fill="#FEF2F2"
                stroke="#FCA5A5"
                strokeWidth="1"
              />
              <text
                x={PAD + 144}
                y={SVG_H - PAD - 16.5}
                textAnchor="middle"
                fontSize="11"
                fontWeight="500"
                fill="#991B1B"
                fontFamily="IBM Plex Sans, sans-serif"
              >
                Δ &lt; 0 · Η παραβολή δεν τέμνει τον άξονα x
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Bottom Interactive Legend & Live Coordinate Readout */}
      <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
        {/* Toggleable Key Layers */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          {solution.status === 'quadratic' && (
            <>
              <button
                type="button"
                onClick={() => setShowVertex((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  showVertex
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700'
                }`}
              >
                {showVertex ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>◆ Κορυφή</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAxis((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  showAxis
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700'
                }`}
              >
                {showAxis ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>┆ Άξονας</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowRoots((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showRoots
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700'
            }`}
          >
            {showRoots ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>● Ρίζες</span>
          </button>
          <button
            type="button"
            onClick={() => setShowYIntercept((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showYIntercept
                ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700'
            }`}
          >
            {showYIntercept ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>■ Τομή y</span>
          </button>
        </div>

        {/* Print-only static legend */}
        <div className="hidden print-only text-xs text-slate-700">
          Μπλε καμπύλη: Παραβολή · ◆ Πορτοκαλί: Κορυφή K · ┆ Διακεκομμένη: Άξονας συμμετρίας · ● Πράσινο: Ρίζες
        </div>

        {/* Live Hover Readout or Drag Hint */}
        <div className="text-xs text-slate-600 font-mono-tabular flex items-center gap-2 no-print">
          {hoverPoint ? (
            <span className="text-blue-800 font-medium">
              Σημείο καμπύλης: ({formatDecimal(hoverPoint.x, 2)}, {formatDecimal(hoverPoint.y, 2)})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-500 font-sans">
              <Move className="w-3.5 h-3.5" />
              Πέρασε το ποντίκι στην καμπύλη ή σύρε για μετακίνηση
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
