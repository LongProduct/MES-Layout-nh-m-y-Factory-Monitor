import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Flame,
  FolderOpen,
  Layers,
  Map as MapIcon,
  Maximize,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BagTransferEvent,
  Building,
  DemoScenario,
  DisplayMode,
  Floor,
  FloorLayout,
  Machine,
  PhysicalBench,
  PhysicalElement,
  PhysicalViewMode,
  PhysicalZone,
  ProductionLine,
  ProductionUnit,
  RuntimeActivityEvent,
  Seat,
  Site,
  Workcenter,
  Worker,
} from '../types/mes';
import {
  getBagWorkloadVisual,
  getSeatStatusVisual,
  getSemanticZoomLabel,
  getSemanticZoomTier,
} from '../utils/vietnameseSearch';
import { SeatCard } from './SeatCard';
import { LiveActivityFeed } from './LiveActivityFeed';
import { FloorSwitcherOverlay } from './FloorSwitcherOverlay';
import { OverviewCanvasViews } from './OverviewCanvasViews';

export interface CanvasFocusRequest {
  x: number;
  y: number;
  w: number;
  h: number;
  floorId?: string;
  targetSeatId?: string;
  targetWcId?: string;
  targetLineId?: string;
  timestamp: number;
}

interface FactoryCanvas2DProps {
  physicalViewMode: PhysicalViewMode;
  sites: Site[];
  buildings: Building[];
  buildingFloors: Floor[];
  allFloorsInScope: Floor[];
  floorLayouts: Record<string, FloorLayout>;
  activeBuilding: Building | undefined;
  activeFloor: Floor | undefined;
  activeFloorLayout: FloorLayout | undefined;
  unitsInScope: ProductionUnit[];
  allScopeWorkcenters: Workcenter[];
  allScopeSeats: Seat[];
  bagCountByFloor: Record<string, number>;
  seatCountByFloor: Record<string, number>;
  canvasWidth: number;
  canvasHeight: number;
  lines: ProductionLine[];
  workcenters: Workcenter[];
  seats: Seat[];
  workers: Worker[];
  machines: Machine[];
  displayMode: DisplayMode;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onChangePhysicalViewMode: (mode: PhysicalViewMode) => void;
  motionEnabled: boolean;
  isSimulationPlaying: boolean;
  selectedSeatId: string | null;
  selectedWcId: string | null;
  selectedLineId: string | null;
  matchedSeatIds: Set<string>;
  matchedWcIds: Set<string>;
  matchedLineIds: Set<string>;
  pulsingTargetId: string | null;
  hasActiveHighlightOrFilter: boolean;
  focusRequest: CanvasFocusRequest | null;
  demoScenario: DemoScenario;
  activeTransfer: BagTransferEvent | null;
  arrivalPulseMap: Record<string, number>;
  updatePulseMap: Record<string, number>;
  badgePulseMap: Record<string, number>;
  resourcePulseMap: Record<string, number>;
  activityEvents: RuntimeActivityEvent[];
  isDispatchMode?: boolean;
  dispatchHasActiveSelection?: boolean;
  dispatchMatchedSeatIds?: Set<string>;
  dispatchHintMap?: Record<string, string>;
  onDropOnSeat?: (seat: Seat, e: React.DragEvent<HTMLDivElement>) => void;
  onSelectSeat: (seat: Seat) => void;
  onSelectWc: (wc: Workcenter) => void;
  onSelectLine: (line: ProductionLine) => void;
  onSelectBuildingOverview: () => void;
  onSelectBuilding: (buildingId: string) => void;
  onSelectFloor: (floorId: string, buildingId?: string) => void;
  onFocusActivityEvent: (event: RuntimeActivityEvent) => void;
  onJumpToTransferDest: (transfer: BagTransferEvent) => void;
  onReconnectDemo: () => void;
  onResetEmptyFilter: () => void;
  /** Optional UI chrome mode: STANDARD preserves Layout nhà máy cũ; MINIMAL powers Layout nhà máy 2 */
  uiMode?: 'STANDARD' | 'MINIMAL';
}

/**
 * Demo-configured Workcenter Bag Density Heatmap scale (not an official production KPI rule)
 */
function getWorkcenterHeatmapStyle(totalBags: number): {
  bg: string;
  border: string;
  label: string;
} {
  if (totalBags === 0) {
    return { bg: 'transparent', border: 'transparent', label: '0 Bag' };
  }
  if (totalBags <= 14) {
    return {
      bg: 'rgba(56, 189, 248, 0.12)',
      border: 'rgba(2, 132, 199, 0.35)',
      label: '1–14 Bag',
    };
  }
  if (totalBags <= 28) {
    return {
      bg: 'rgba(245, 158, 11, 0.16)',
      border: 'rgba(217, 119, 6, 0.45)',
      label: '15–28 Bag',
    };
  }
  return {
    bg: 'rgba(239, 68, 68, 0.18)',
    border: 'rgba(220, 38, 38, 0.50)',
    label: '29+ Bag',
  };
}

/**
 * Single Active Bag Transfer Path Overlay (1 event at a time, auto-clears after animation)
 */
const BagTransferOverlay: React.FC<{
  transfer: BagTransferEvent;
  fromPos: { x: number; y: number };
  toPos: { x: number; y: number };
  motionEnabled: boolean;
}> = React.memo(({ transfer, fromPos, toPos, motionEnabled }) => {
  const [progress, setProgress] = useState(motionEnabled ? 0 : 1);

  useEffect(() => {
    if (!motionEnabled) {
      setProgress(1);
      return;
    }
    setProgress(0);
    const start = performance.now();
    const duration = 1250;
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setProgress(eased);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [transfer.id, motionEnabled]);

  const x0 = fromPos.x;
  const y0 = fromPos.y;
  const x2 = toPos.x;
  const y2 = toPos.y;
  const dx = x2 - x0;
  const dy = y2 - y0;
  const dist = Math.hypot(dx, dy) || 1;
  const arcOffset = Math.min(72, Math.max(26, dist * 0.22));
  const cx = (x0 + x2) / 2 - (dy / dist) * arcOffset * 0.45;
  const cy = (y0 + y2) / 2 - arcOffset;

  const inv = 1 - progress;
  const curX = inv * inv * x0 + 2 * inv * progress * cx + progress * progress * x2;
  const curY = inv * inv * y0 + 2 * inv * progress * cy + progress * progress * y2;

  const pad = 120;
  const minX = Math.min(x0, x2, cx) - pad;
  const minY = Math.min(y0, y2, cy) - pad;
  const maxX = Math.max(x0, x2, cx) + pad;
  const maxY = Math.max(y0, y2, cy) + pad;
  const svgW = Math.max(100, maxX - minX);
  const svgH = Math.max(100, maxY - minY);

  return (
    <svg
      aria-hidden="true"
      style={{ left: minX, top: minY, width: svgW, height: svgH }}
      viewBox={`${minX} ${minY} ${svgW} ${svgH}`}
      className="pointer-events-none absolute z-40 overflow-visible"
    >
      <defs>
        <marker
          id="mes-transfer-arrow"
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="3"
          orient="auto"
        >
          <path d="M0,0 L7,3 L0,6 Z" fill="#D97706" />
        </marker>
      </defs>

      <path
        d={`M ${x0} ${y0} Q ${cx} ${cy} ${x2} ${y2}`}
        fill="none"
        stroke="rgba(234, 179, 8, 0.28)"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <path
        d={`M ${x0} ${y0} Q ${cx} ${cy} ${x2} ${y2}`}
        fill="none"
        stroke="#D97706"
        strokeWidth="2.5"
        strokeDasharray="6 5"
        strokeLinecap="round"
        markerEnd="url(#mes-transfer-arrow)"
        className={motionEnabled ? 'mes-anim-transfer-dash' : ''}
      />

      <circle cx={x0} cy={y0} r="7" fill="none" stroke="#94A3B8" strokeWidth="2" />

      <g transform={`translate(${curX}, ${curY})`}>
        <circle r="11" fill="#FEF08A" opacity="0.7" />
        <circle r="7" fill="#EAB308" stroke="#FFFFFF" strokeWidth="2" />
        <rect
          x="10"
          y="-10"
          width="110"
          height="19"
          rx="4"
          fill="#0F172A"
          opacity="0.92"
        />
        <text
          x="16"
          y="3"
          fill="#FFFFFF"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="600"
        >
          {transfer.bagCode} →
        </text>
      </g>
    </svg>
  );
});

/**
 * Memoized HTML5 Canvas Minimap Backdrop for CAD 2D Floorplan
 */
const MinimapCanvasBackdrop: React.FC<{
  width: number;
  height: number;
  miniScale: number;
  canvasWidth: number;
  canvasHeight: number;
  activeFloorLayout: FloorLayout | undefined;
  lines: ProductionLine[];
  workcenters: Workcenter[];
  seats: Seat[];
  displayMode: DisplayMode;
  wcMap: Map<string, Workcenter>;
}> = React.memo(
  ({
    width,
    height,
    miniScale,
    canvasWidth,
    canvasHeight,
    activeFloorLayout,
    lines,
    workcenters,
    seats,
    displayMode,
    wcMap,
  }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.fillRect(0, 0, canvasWidth * miniScale, canvasHeight * miniScale);
      ctx.strokeRect(0, 0, canvasWidth * miniScale, canvasHeight * miniScale);

      if (activeFloorLayout) {
        ctx.fillStyle = '#E2E8F0';
        for (const b of activeFloorLayout.benches) {
          ctx.fillRect(
            b.x * miniScale,
            b.y * miniScale,
            Math.max(1.5, b.w * miniScale),
            Math.max(2, b.h * miniScale)
          );
        }
      }

      for (const line of lines) {
        const box = activeFloorLayout?.lineFrames[line.id] ?? line;
        ctx.strokeStyle = line.configStatus === 'INACTIVE' ? '#CBD5E1' : `${line.color}88`;
        ctx.strokeRect(
          box.x * miniScale,
          box.y * miniScale,
          box.w * miniScale,
          box.h * miniScale
        );
      }

      const dotSize = Math.max(2.2, 44 * miniScale);
      for (const seat of seats) {
        const wc = wcMap.get(seat.wcId);
        if (!wc) continue;
        const wcBox = activeFloorLayout?.wcFrames[wc.id] ?? wc;
        const color =
          seat.configStatus === 'INACTIVE'
            ? '#94A3B8'
            : displayMode === 'BAG_WORKLOAD'
            ? getBagWorkloadVisual(seat.bags.length).dotColor
            : getSeatStatusVisual(seat.bags).visual.dotColor;
        ctx.fillStyle = color;
        ctx.fillRect(
          (wcBox.x + seat.x) * miniScale,
          (wcBox.y + seat.y) * miniScale,
          dotSize,
          dotSize
        );
      }
    }, [
      width,
      height,
      miniScale,
      canvasWidth,
      canvasHeight,
      activeFloorLayout,
      lines,
      workcenters,
      seats,
      displayMode,
      wcMap,
    ]);

    return (
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        className="block pointer-events-none"
      />
    );
  }
);

/**
 * CAD Layer 1 Renderer: Static Physical Architectural Elements (Physical Layout Mode)
 */
const PhysicalElementView: React.FC<{
  el: PhysicalElement;
  offsetX: number;
  offsetY: number;
  showDimensions: boolean;
}> = React.memo(({ el, offsetX, offsetY, showDimensions }) => {
  const left = offsetX + el.x;
  const top = offsetY + el.y;

  switch (el.type) {
    case 'WALL':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute bg-slate-700 pointer-events-none"
        />
      );
    case 'PILLAR':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          title="Cột kết cấu"
          className="absolute bg-slate-400/80 border-[1.5px] border-slate-700 pointer-events-none"
        />
      );
    case 'ROOM':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border-2 border-slate-700 bg-slate-50/70 flex items-center justify-center pointer-events-none"
        >
          {el.label && (
            <span className="font-display font-bold text-2xl tracking-wider text-slate-700">
              {el.label}
            </span>
          )}
        </div>
      );
    case 'ROLLER_DOOR':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute bg-slate-600 border border-slate-800 flex items-center justify-center pointer-events-none"
        >
          {el.label && (
            <span className="absolute top-full mt-0.5 text-[10px] font-medium text-slate-700 whitespace-nowrap">
              {el.label}
            </span>
          )}
        </div>
      );
    case 'DOOR':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute bg-amber-50 border border-slate-700 flex items-center justify-center pointer-events-none"
        >
          {el.label && (
            <span className="text-[10px] font-medium text-slate-700 whitespace-nowrap">
              {el.label}
            </span>
          )}
        </div>
      );
    case 'SINK':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border-[1.5px] border-slate-700 bg-sky-50/60 flex items-center justify-center pointer-events-none"
        >
          <span
            className={`text-[10px] font-medium text-slate-700 whitespace-nowrap ${
              el.orientation === 'VERTICAL' ? '-rotate-90' : ''
            }`}
          >
            {el.label ?? 'Bồn rửa tay'}
          </span>
        </div>
      );
    case 'AMANO':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border border-slate-700 bg-white flex items-center justify-center pointer-events-none"
        >
          <span className="text-[10px] font-medium text-slate-800">{el.label ?? 'Amano'}</span>
        </div>
      );
    case 'RESTROOM':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border border-slate-600 bg-slate-100/80 flex items-center justify-around px-2 pointer-events-none"
        >
          <span className="w-3 h-3 rounded-full border border-slate-500" />
          <span className="w-px h-full bg-slate-400" />
          <span className="w-3 h-3 rounded-full border border-slate-500" />
          <span className="w-px h-full bg-slate-400" />
          <span className="w-3 h-3 rounded-full border border-slate-500" />
        </div>
      );
    case 'ARROW_UP':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute flex items-center justify-center pointer-events-none"
        >
          <svg
            viewBox="0 0 28 100"
            className="w-full h-full text-slate-700"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M14 94 V12 M4 24 L14 8 L24 24" />
          </svg>
        </div>
      );
    case 'SUPERVISOR_DESK':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border-[1.5px] border-slate-800 bg-amber-50/70 flex items-center justify-center pointer-events-none"
        >
          <span className="text-[11px] font-medium text-slate-900">
            {el.label ?? 'Bàn tổ trưởng'}
          </span>
        </div>
      );
    case 'TRANSFER_TABLE':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border-[1.5px] border-slate-700 bg-slate-50 flex items-center justify-center pointer-events-none"
        >
          <span className="-rotate-90 text-[10px] text-slate-700 whitespace-nowrap">
            {el.label ?? 'Bàn trung chuyển'}
          </span>
        </div>
      );
    case 'SORTING_TABLE':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border-[1.5px] border-slate-800 bg-white flex items-center justify-center pointer-events-none"
        >
          <span className="text-[10px] font-medium text-slate-800">
            {el.label ?? 'Bàn lựa hàng'}
          </span>
        </div>
      );
    case 'RACK':
      return (
        <div
          style={{ left, top, width: el.w, height: el.h }}
          className="absolute border border-slate-700 bg-slate-100/70 flex items-center justify-center pointer-events-none"
        >
          {el.label && (
            <span className="text-[9px] text-slate-600 text-center px-1">{el.label}</span>
          )}
        </div>
      );
    case 'DIMENSION':
      return null;
    default:
      return null;
  }
});

/**
 * CAD Layer 1 Renderer: Physical Bench / Table divided into CAD rows x cols cells
 */
const PhysicalBenchView: React.FC<{
  bench: PhysicalBench;
  offsetX: number;
  offsetY: number;
}> = React.memo(({ bench, offsetX, offsetY }) => {
  const cells = bench.rows * bench.cols;
  return (
    <div
      style={{
        left: offsetX + bench.x,
        top: offsetY + bench.y,
        width: bench.w,
        height: bench.h,
        gridTemplateColumns: `repeat(${bench.cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${bench.rows}, minmax(0, 1fr))`,
      }}
      className="absolute grid border-[1.5px] border-slate-800 bg-white/95 pointer-events-none"
    >
      {Array.from({ length: cells }).map((_, idx) => (
        <div
          key={idx}
          className="border border-slate-400/80 flex items-center justify-center overflow-hidden px-0.5"
        >
          <span
            className={`text-[10px] font-medium text-slate-800 leading-none select-none ${
              bench.w < 68 && bench.h > 140 ? '-rotate-90 whitespace-nowrap' : 'truncate'
            }`}
          >
            {bench.label}
          </span>
        </div>
      ))}
    </div>
  );
});

export const FactoryCanvas2D: React.FC<FactoryCanvas2DProps> = ({
  physicalViewMode,
  sites,
  buildings,
  buildingFloors,
  allFloorsInScope,
  floorLayouts,
  activeBuilding,
  activeFloor,
  activeFloorLayout,
  unitsInScope,
  allScopeWorkcenters,
  allScopeSeats,
  bagCountByFloor,
  seatCountByFloor,
  canvasWidth,
  canvasHeight,
  lines,
  workcenters,
  seats,
  workers,
  machines,
  displayMode,
  onChangeDisplayMode,
  onChangePhysicalViewMode,
  motionEnabled,
  isSimulationPlaying,
  selectedSeatId,
  selectedWcId,
  selectedLineId,
  matchedSeatIds,
  matchedWcIds,
  matchedLineIds,
  pulsingTargetId,
  hasActiveHighlightOrFilter,
  focusRequest,
  demoScenario,
  activeTransfer,
  arrivalPulseMap,
  updatePulseMap,
  badgePulseMap,
  resourcePulseMap,
  activityEvents,
  isDispatchMode = false,
  dispatchHasActiveSelection = false,
  dispatchMatchedSeatIds,
  dispatchHintMap,
  onDropOnSeat,
  onSelectSeat,
  onSelectWc,
  onSelectLine,
  onSelectBuildingOverview,
  onSelectBuilding,
  onSelectFloor,
  onFocusActivityEvent,
  onJumpToTransferDest,
  onReconnectDemo,
  onResetEmptyFilter,
  uiMode = 'STANDARD',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.75);
  const [pan, setPan] = useState({ x: 28, y: 24 });
  const [isPanning, setIsPanning] = useState(false);
  const [isAnimatingCamera, setIsAnimatingCamera] = useState(false);
  const cameraTimerRef = useRef<number | null>(null);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [collapsedWcs, setCollapsedWcs] = useState<Record<string, boolean>>({});
  const [collapsedLines, setCollapsedLines] = useState<Record<string, boolean>>({});
  const [viewportSize, setViewportSize] = useState({ width: 960, height: 640 });

  // Per-floor independent camera { scale, pan } store
  const floorCameraRef = useRef<
    Record<string, { scale: number; pan: { x: number; y: number } }>
  >({});
  const prevFloorIdRef = useRef<string | undefined>(activeFloor?.id);
  const lastFocusTimestampRef = useRef<number>(0);

  // 3-Layer visibility toggles + Workcenter Bag Density Heatmap toggle
  const [showPhysicalLayer, setShowPhysicalLayer] = useState(true);
  const [showResourceLayer, setShowResourceLayer] = useState(true);
  const [showRuntimeLayer, setShowRuntimeLayer] = useState(true);
  const [showWcHeatmap, setShowWcHeatmap] = useState(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(uiMode !== 'MINIMAL');
  const displayMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMinimapOpen(uiMode !== 'MINIMAL');
  }, [uiMode]);

  useEffect(() => {
    if (!displayMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (displayMenuRef.current && !displayMenuRef.current.contains(e.target as Node)) {
        setDisplayMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [displayMenuOpen]);

  const triggerSmoothCamera = useCallback(() => {
    if (!motionEnabled) {
      setIsAnimatingCamera(false);
      return;
    }
    if (cameraTimerRef.current) {
      window.clearTimeout(cameraTimerRef.current);
    }
    setIsAnimatingCamera(true);
    cameraTimerRef.current = window.setTimeout(() => {
      setIsAnimatingCamera(false);
    }, 440);
  }, [motionEnabled]);

  useEffect(() => {
    return () => {
      if (cameraTimerRef.current) {
        window.clearTimeout(cameraTimerRef.current);
      }
    };
  }, []);

  const workerMap = useMemo(() => new Map(workers.map((w) => [w.id, w])), [workers]);
  const machineMap = useMemo(() => new Map(machines.map((m) => [m.id, m])), [machines]);
  const wcMap = useMemo(() => new Map(workcenters.map((w) => [w.id, w])), [workcenters]);
  const seatMap = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);

  const seatsByWcId = useMemo(() => {
    const map = new Map<string, Seat[]>();
    for (const seat of seats) {
      const list = map.get(seat.wcId);
      if (list) list.push(seat);
      else map.set(seat.wcId, [seat]);
    }
    return map;
  }, [seats]);

  const wcsByLineId = useMemo(() => {
    const map = new Map<string, Workcenter[]>();
    for (const wc of workcenters) {
      if (wc.parentType === 'LINE') {
        const list = map.get(wc.parentId);
        if (list) list.push(wc);
        else map.set(wc.parentId, [wc]);
      }
    }
    return map;
  }, [workcenters]);

  // Keep per-floor camera synced on changes
  useEffect(() => {
    if (activeFloor?.id && physicalViewMode === 'FLOOR_LAYOUT') {
      floorCameraRef.current[activeFloor.id] = { scale, pan };
    }
  }, [activeFloor?.id, physicalViewMode, scale, pan]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [physicalViewMode]);

  const fitView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const padX = 48;
    const padY = 48;
    const scaleX = (rect.width - padX * 2) / Math.max(1, canvasWidth);
    const scaleY = (rect.height - padY * 2) / Math.max(1, canvasHeight);
    const nextScale = Math.min(Math.max(Math.min(scaleX, scaleY), 0.16), 1.0);
    const offsetX = (rect.width - canvasWidth * nextScale) / 2;
    const offsetY = (rect.height - canvasHeight * nextScale) / 2;
    triggerSmoothCamera();
    setScale(nextScale);
    setPan({ x: Math.max(16, offsetX), y: Math.max(16, offsetY) });
  }, [canvasWidth, canvasHeight, triggerSmoothCamera]);

  // Restore saved camera when switching floors, or fitView if first visit
  useEffect(() => {
    if (physicalViewMode !== 'FLOOR_LAYOUT' || !activeFloor?.id) return;

    const prevId = prevFloorIdRef.current;
    prevFloorIdRef.current = activeFloor.id;

    const hasRecentFocus = focusRequest && Date.now() - focusRequest.timestamp < 250;
    if (hasRecentFocus) return;

    const saved = floorCameraRef.current[activeFloor.id];
    if (saved && prevId !== activeFloor.id) {
      setIsAnimatingCamera(false);
      setScale(saved.scale);
      setPan(saved.pan);
      return;
    }

    const raf = window.requestAnimationFrame(() => {
      fitView();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeFloor?.id, physicalViewMode, canvasWidth, canvasHeight, fitView, focusRequest]);

  useEffect(() => {
    if (!focusRequest || physicalViewMode !== 'FLOOR_LAYOUT') return;
    if (lastFocusTimestampRef.current === focusRequest.timestamp) return;
    lastFocusTimestampRef.current = focusRequest.timestamp;

    const raf = window.requestAnimationFrame(() => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();

      let box = {
        x: focusRequest.x,
        y: focusRequest.y,
        w: focusRequest.w,
        h: focusRequest.h,
      };

      if (activeFloorLayout) {
        if (focusRequest.targetSeatId) {
          const seatObj = seatMap.get(focusRequest.targetSeatId);
          const wcBox = seatObj ? activeFloorLayout.wcFrames[seatObj.wcId] : undefined;
          if (seatObj && wcBox) {
            box = {
              x: wcBox.x + seatObj.x,
              y: wcBox.y + seatObj.y,
              w: 64,
              h: 64,
            };
          }
        } else if (focusRequest.targetWcId && activeFloorLayout.wcFrames[focusRequest.targetWcId]) {
          box = activeFloorLayout.wcFrames[focusRequest.targetWcId];
        } else if (focusRequest.targetLineId && activeFloorLayout.lineFrames[focusRequest.targetLineId]) {
          box = activeFloorLayout.lineFrames[focusRequest.targetLineId];
        }
      }

      const targetPadding = 160;
      const targetScaleX = (rect.width - targetPadding) / Math.max(box.w, 160);
      const targetScaleY = (rect.height - targetPadding) / Math.max(box.h, 160);
      const targetScale = Math.min(Math.max(Math.min(targetScaleX, targetScaleY), 0.65), 1.35);

      const centerX = box.x + box.w / 2;
      const centerY = box.y + box.h / 2;
      triggerSmoothCamera();
      setScale(targetScale);
      setPan({
        x: rect.width / 2 - centerX * targetScale,
        y: rect.height / 2 - centerY * targetScale,
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    focusRequest,
    physicalViewMode,
    activeFloorLayout,
    seatMap,
    triggerSmoothCamera,
  ]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (isAnimatingCamera) setIsAnimatingCamera(false);
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    const nextScale = Math.min(Math.max(scale * factor, 0.14), 1.85);
    const worldX = (mouseX - pan.x) / scale;
    const worldY = (mouseY - pan.y) / scale;

    setScale(nextScale);
    setPan({
      x: mouseX - worldX * nextScale,
      y: mouseY - worldY * nextScale,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    if (isAnimatingCamera) setIsAnimatingCamera(false);
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setPan({
      x: panStartRef.current.panX + dx,
      y: panStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsPanning(false);
  };

  const adjustZoom = (delta: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const nextScale = Math.min(Math.max(scale + delta, 0.14), 1.85);
    const worldX = (cx - pan.x) / scale;
    const worldY = (cy - pan.y) / scale;
    triggerSmoothCamera();
    setScale(nextScale);
    setPan({ x: cx - worldX * nextScale, y: cy - worldY * nextScale });
  };

  const worldViewport = useMemo(() => {
    const bufferScreen = 260;
    return {
      minX: (-pan.x - bufferScreen) / scale,
      minY: (-pan.y - bufferScreen) / scale,
      maxX: (viewportSize.width - pan.x + bufferScreen) / scale,
      maxY: (viewportSize.height - pan.y + bufferScreen) / scale,
    };
  }, [pan.x, pan.y, scale, viewportSize.width, viewportSize.height]);

  const isBoxInViewport = (x: number, y: number, w: number, h: number) => {
    return (
      x + w >= worldViewport.minX &&
      x <= worldViewport.maxX &&
      y + h >= worldViewport.minY &&
      y <= worldViewport.maxY
    );
  };

  const zoomTier = getSemanticZoomTier(scale);
  const isEmpty =
    demoScenario === 'EMPTY_LAYOUT' ||
    (physicalViewMode === 'FLOOR_LAYOUT' && (!activeFloor || workcenters.length === 0));

  const minimapW = 196;
  const minimapH = Math.max(
    88,
    Math.min(168, Math.round((canvasHeight / Math.max(1, canvasWidth)) * minimapW))
  );
  const miniScale = Math.min(
    minimapW / Math.max(1, canvasWidth),
    minimapH / Math.max(1, canvasHeight)
  );

  const vpLeft = (-pan.x / scale) * miniScale;
  const vpTop = (-pan.y / scale) * miniScale;
  const vpWidth = (viewportSize.width / scale) * miniScale;
  const vpHeight = (viewportSize.height / scale) * miniScale;

  const handleMinimapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / miniScale;
    const clickY = (e.clientY - rect.top) / miniScale;
    setPan({
      x: viewportSize.width / 2 - clickX * scale,
      y: viewportSize.height / 2 - clickY * scale,
    });
  };

  let renderedSeatCount = 0;
  const effectiveHeatmapVisible = showWcHeatmap || displayMode === 'BAG_WORKLOAD';

  // Resolve Intra-Floor Bag Transfer endpoint coordinates in CAD 2D space
  const activeTransferPositions = useMemo(() => {
    if (!activeTransfer || activeTransfer.isCrossFloor || !activeFloorLayout) return null;
    const fromSeat = seatMap.get(activeTransfer.fromSeatId);
    const toSeat = seatMap.get(activeTransfer.toSeatId);
    if (!fromSeat || !toSeat) return null;
    const fromWc = wcMap.get(fromSeat.wcId);
    const toWc = wcMap.get(toSeat.wcId);
    if (!fromWc || !toWc) return null;
    const fromBox = activeFloorLayout.wcFrames[fromWc.id] ?? fromWc;
    const toBox = activeFloorLayout.wcFrames[toWc.id] ?? toWc;
    return {
      fromPos: {
        x: fromBox.x + fromSeat.x + 22,
        y: fromBox.y + fromSeat.y + 22,
      },
      toPos: {
        x: toBox.x + toSeat.x + 22,
        y: toBox.y + toSeat.y + 22,
      },
    };
  }, [activeTransfer, activeFloorLayout, seatMap, wcMap]);

  return (
    <div
      className={`relative flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden factory-grid-bg ${
        !motionEnabled ? 'mes-motion-paused' : ''
      }`}
    >
      {/* Disconnected State Banner */}
      {demoScenario === 'DISCONNECTED' && (
        <div
          role="alert"
          className="bg-orange-50 border-b border-orange-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 z-30 shrink-0"
        >
          <div className="flex items-center gap-2 text-xs text-orange-900">
            <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0" />
            <span className="font-medium">
              Mất kết nối dữ liệu thời gian thực (WebSocket/SSE):
            </span>
            <span className="text-orange-800">
              Dữ liệu hiển thị có thể bị trễ. Hệ thống đang tạm dừng cập nhật tự động.
            </span>
          </div>
          <button
            type="button"
            onClick={onReconnectDemo}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-orange-600 hover:bg-orange-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử kết nối lại</span>
          </button>
        </div>
      )}

      {/* Main Interactive 2D Control Center Canvas OR Overview Schematic */}
      {isEmpty ? (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 text-center shadow-xs">
            <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <FolderOpen className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-display font-semibold text-slate-900">
              Chưa có Layout 2D cho phạm vi đang xem
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Tầng hoặc phân xưởng này chưa được cấu hình tọa độ mặt bằng hoặc bộ lọc hiện tại không có dữ liệu.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={onResetEmptyFilter}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
              >
                Quay lại tầng có dữ liệu
              </button>
            </div>
          </div>
        </div>
      ) : physicalViewMode !== 'FLOOR_LAYOUT' ? (
        <div className="flex-1 relative flex flex-col min-h-0 overflow-hidden">
          <OverviewCanvasViews
            mode={physicalViewMode}
            sites={sites}
            buildings={buildings}
            floors={allFloorsInScope}
            floorLayouts={floorLayouts}
            units={unitsInScope}
            workcenters={allScopeWorkcenters}
            seats={allScopeSeats}
            selectedBuildingId={activeBuilding?.id ?? buildings[0]?.id ?? ''}
            activeTransfer={activeTransfer}
            onSelectBuilding={(bId) => {
              onSelectBuilding(bId);
              onChangePhysicalViewMode('BUILDING_OVERVIEW');
            }}
            onSelectFloor={(fId, bId) => {
              onSelectFloor(fId, bId);
            }}
          />

          {physicalViewMode === 'BUILDING_OVERVIEW' && (
            <FloorSwitcherOverlay
              building={activeBuilding}
              floors={buildingFloors}
              activeFloorId={activeFloor?.id ?? null}
              physicalViewMode={physicalViewMode}
              bagCountByFloor={bagCountByFloor}
              seatCountByFloor={seatCountByFloor}
              activeTransfer={activeTransfer}
              onSelectFloor={(fId) => onSelectFloor(fId, activeBuilding?.id)}
              onSelectBuildingOverview={onSelectBuildingOverview}
            />
          )}
        </div>
      ) : (
        <div
          ref={containerRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`flex-1 relative overflow-hidden touch-none ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Smooth Floor Crossfade / Subtle Slide Transition */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFloor?.id ?? 'floor-empty'}
              initial={motionEnabled ? { opacity: 0, y: 5 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={motionEnabled ? { opacity: 0, y: -5 } : { opacity: 0 }}
              transition={{ duration: motionEnabled ? 0.18 : 0, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              {/* Transformed 2D Floorplan World */}
              <div
                style={{
                  width: canvasWidth,
                  height: canvasHeight,
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                  transformOrigin: '0 0',
                  willChange: 'transform',
                  transition:
                    isAnimatingCamera && motionEnabled
                      ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
                      : 'none',
                }}
                className="absolute top-0 left-0"
              >
                {/* CAD 2D Floorplan (Preserved Coordinates & Geometry) */}
                <>
                    {activeFloor && (
                      <div
                        style={{
                          left: 0,
                          top: 0,
                          width: canvasWidth,
                          height: canvasHeight,
                        }}
                        className="absolute bg-white border border-slate-300 rounded-md shadow-xs pointer-events-none"
                      >
                        <div className="px-3 py-1 border-b border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500 bg-slate-50/80 rounded-t-md">
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {activeBuilding?.code} · {activeFloor.shortLabel} · {activeFloor.name}
                          </span>
                          <span className="font-mono-tabular">
                            {canvasWidth} × {canvasHeight}
                          </span>
                        </div>
                      </div>
                    )}

                    {activeFloorLayout &&
                      activeFloorLayout.zones.length > 1 &&
                      activeFloorLayout.zones.map((zone: PhysicalZone) => (
                        <div
                          key={zone.id}
                          style={{
                            left: zone.x,
                            top: zone.y,
                            width: zone.w,
                            height: zone.h,
                            borderColor: `${zone.color}55`,
                          }}
                          className="absolute rounded-md border border-dashed bg-slate-50/25 pointer-events-none"
                        >
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-white/95 border-b border-r border-slate-200 rounded-tl-md rounded-br-md text-[10px] font-semibold text-slate-800">
                            <span
                              className="w-2 h-2 rounded-xs shrink-0"
                              style={{ backgroundColor: zone.color }}
                            />
                            <span>
                              {zone.code} · {zone.name}
                            </span>
                          </div>
                        </div>
                      ))}

                    {showPhysicalLayer && activeFloorLayout && (
                      <>
                        {activeFloorLayout.elements.map((el) => {
                          if (
                            !isBoxInViewport(
                              el.x,
                              el.y,
                              Math.max(40, el.w),
                              Math.max(40, el.h)
                            )
                          ) {
                            return null;
                          }
                          return (
                            <PhysicalElementView
                              key={el.id}
                              el={el}
                              offsetX={0}
                              offsetY={0}
                              showDimensions={false}
                            />
                          );
                        })}

                        {activeFloorLayout.benches.map((bench) => {
                          const parentWc = wcMap.get(bench.wcId);
                          if (!parentWc) return null;
                          if (
                            parentWc.parentType === 'LINE' &&
                            collapsedLines[parentWc.parentId]
                          ) {
                            return null;
                          }
                          if (collapsedWcs[parentWc.id]) return null;
                          if (!isBoxInViewport(bench.x, bench.y, bench.w, bench.h)) {
                            return null;
                          }
                          return (
                            <PhysicalBenchView
                              key={bench.id}
                              bench={bench}
                              offsetX={0}
                              offsetY={0}
                            />
                          );
                        })}
                      </>
                    )}

                    {showResourceLayer &&
                      lines.map((line) => {
                        const lineBox = activeFloorLayout?.lineFrames[line.id] ?? {
                          x: line.x,
                          y: line.y,
                          w: line.w,
                          h: line.h,
                        };
                        const isLineCollapsed = Boolean(collapsedLines[line.id]);
                        const lineH = isLineCollapsed ? 58 : lineBox.h;

                        if (!isBoxInViewport(lineBox.x, lineBox.y, lineBox.w, lineH)) {
                          return null;
                        }

                        const isInactive = line.configStatus === 'INACTIVE';
                        const lineWcs = wcsByLineId.get(line.id) ?? [];
                        let lineSeatCount = 0;
                        let runningCount = 0;
                        let anyChildMatched = false;

                        for (const w of lineWcs) {
                          if (matchedWcIds.has(w.id)) anyChildMatched = true;
                          const ws = seatsByWcId.get(w.id) ?? [];
                          lineSeatCount += ws.length;
                          for (const s of ws) {
                            if (matchedSeatIds.has(s.id)) anyChildMatched = true;
                            if (s.bags.some((b) => b.status === 'ON' || b.status === 'SETUP')) {
                              runningCount++;
                            }
                          }
                        }

                        const isLineMatched = matchedLineIds.has(line.id);
                        const isLineDimmed =
                          hasActiveHighlightOrFilter && !isLineMatched && !anyChildMatched;
                        const isLinePulsing = pulsingTargetId === `line:${line.id}`;

                        return (
                          <div
                            key={line.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectLine(line);
                            }}
                            style={{
                              left: lineBox.x,
                              top: lineBox.y,
                              width: lineBox.w,
                              height: lineH,
                              opacity: isLineDimmed ? 0.2 : 1,
                              borderColor: isInactive
                                ? '#CBD5E1'
                                : selectedLineId === line.id
                                ? '#2563EB'
                                : `${line.color}45`,
                            }}
                            className={`absolute rounded-md border border-dashed pointer-events-none transition-opacity duration-150 ${
                              isInactive ? 'bg-slate-100/50' : 'bg-transparent'
                            } ${isLinePulsing ? 'animate-search-pulse-twice' : ''}`}
                          >
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectLine(line);
                              }}
                              className="pointer-events-auto inline-flex items-center gap-2 px-2.5 py-1 bg-white/95 border-b border-r border-slate-200 rounded-tl-md rounded-br-md shadow-2xs cursor-pointer"
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCollapsedLines((prev) => ({
                                    ...prev,
                                    [line.id]: !prev[line.id],
                                  }));
                                }}
                                aria-label={
                                  isLineCollapsed ? `Mở rộng ${line.name}` : `Thu gọn ${line.name}`
                                }
                                className="p-0.5 rounded hover:bg-slate-100 text-slate-500"
                              >
                                {isLineCollapsed ? (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <span
                                className="w-2 h-2 rounded-xs shrink-0"
                                style={{ backgroundColor: isInactive ? '#94A3B8' : line.color }}
                              />
                              <span className="font-display text-xs font-bold text-slate-900">
                                {line.name}
                              </span>
                              <span className="font-mono-tabular text-[10px] text-slate-500">
                                {runningCount}/{lineSeatCount}
                              </span>
                            </div>

                            {isLineCollapsed && (
                              <div className="px-3 py-1 text-xs text-slate-600 flex items-center justify-between">
                                <span>
                                  {lineWcs.length} Workcenter · {lineSeatCount} Seat (Thu gọn)
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}

                    {workcenters.map((wc) => {
                      if (wc.parentType === 'LINE' && collapsedLines[wc.parentId]) {
                        return null;
                      }

                      const wcBox = activeFloorLayout?.wcFrames[wc.id] ?? {
                        x: wc.x,
                        y: wc.y,
                        w: wc.w,
                        h: wc.h,
                      };
                      const isWcCollapsed = Boolean(collapsedWcs[wc.id]);
                      const wcH = isWcCollapsed ? 76 : wcBox.h;

                      if (!isBoxInViewport(wcBox.x, wcBox.y, wcBox.w, wcH)) {
                        return null;
                      }

                      const wcSeats = seatsByWcId.get(wc.id) ?? [];
                      let onCount = 0;
                      let wcTotalBags = 0;
                      let anySeatMatched = false;

                      for (const s of wcSeats) {
                        wcTotalBags += s.bags.length;
                        if (matchedSeatIds.has(s.id)) anySeatMatched = true;
                        if (s.bags.some((b) => b.status === 'ON' || b.status === 'SETUP')) {
                          onCount++;
                        }
                      }

                      const heatmapStyle = getWorkcenterHeatmapStyle(wcTotalBags);
                      const isWcMatched = matchedWcIds.has(wc.id);
                      const isWcDimmed =
                        hasActiveHighlightOrFilter && !isWcMatched && !anySeatMatched;
                      const isWcPulsing = pulsingTargetId === `wc:${wc.id}`;

                      return (
                        <div
                          key={wc.id}
                          style={{
                            left: wcBox.x,
                            top: wcBox.y,
                            width: wcBox.w,
                            height: wcH,
                            opacity: isWcDimmed ? 0.2 : 1,
                            backgroundColor: effectiveHeatmapVisible ? heatmapStyle.bg : undefined,
                            borderColor:
                              effectiveHeatmapVisible && selectedWcId !== wc.id
                                ? heatmapStyle.border
                                : undefined,
                          }}
                          className={`absolute rounded transition-[opacity,background-color,border-color] duration-300 pointer-events-none ${
                            showResourceLayer || effectiveHeatmapVisible
                              ? selectedWcId === wc.id
                                ? 'border-[1.5px] border-blue-500 bg-blue-50/10'
                                : wc.parentType === 'UNIT'
                                ? 'border border-dashed border-teal-500/50 bg-teal-50/10'
                                : effectiveHeatmapVisible
                                ? 'border'
                                : 'border border-transparent hover:border-slate-300/80'
                              : ''
                          } ${isWcPulsing ? 'animate-search-pulse-twice z-20' : ''}`}
                        >
                          {(showResourceLayer || effectiveHeatmapVisible) && (
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectWc(wc);
                              }}
                              className="pointer-events-auto inline-flex items-center gap-1 px-1.5 py-0.5 bg-white/90 border border-slate-200/90 rounded text-[10px] text-slate-700 cursor-pointer shadow-2xs"
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCollapsedWcs((prev) => ({
                                    ...prev,
                                    [wc.id]: !prev[wc.id],
                                  }));
                                }}
                                aria-label={
                                  isWcCollapsed ? `Mở rộng ${wc.name}` : `Thu gọn ${wc.name}`
                                }
                                className="text-slate-400 hover:text-slate-700"
                              >
                                {isWcCollapsed ? (
                                  <ChevronRight className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                              <span className="font-mono-tabular font-semibold text-slate-900">
                                {wc.code}
                              </span>
                              <span className="font-mono-tabular text-slate-500">
                                {effectiveHeatmapVisible
                                  ? `${wcTotalBags} Bag`
                                  : `${onCount}/${wcSeats.length}`}
                              </span>
                            </div>
                          )}

                          {isWcCollapsed ? (
                            <div className="pointer-events-auto mt-1 mx-1 p-2 rounded bg-white/95 border border-slate-200 text-[11px] flex items-center justify-between gap-2 shadow-xs">
                              <span className="truncate text-slate-700">
                                {wc.name} ({onCount}/{wcSeats.length} đang chạy · {wcTotalBags} Bag)
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCollapsedWcs((prev) => ({ ...prev, [wc.id]: false }));
                                }}
                                className="text-blue-700 font-medium shrink-0"
                              >
                                Mở
                              </button>
                            </div>
                          ) : (
                            showRuntimeLayer && (
                              <div className="relative w-full h-full pointer-events-none">
                                {wcSeats.map((seat) => {
                                  const absSeatX = wcBox.x + seat.x;
                                  const absSeatY = wcBox.y + seat.y;
                                  if (!isBoxInViewport(absSeatX, absSeatY, 44, 44)) {
                                    return null;
                                  }
                                  renderedSeatCount++;

                                  const effectiveWorkerId =
                                    seat.executionMode === 'HUMAN_MACHINE'
                                      ? seat.overlayWorkerId ?? seat.workerId
                                      : seat.workerId;
                                  const worker = effectiveWorkerId
                                    ? workerMap.get(effectiveWorkerId)
                                    : undefined;
                                  const machine = seat.machineId
                                    ? machineMap.get(seat.machineId)
                                    : undefined;

                                  const isMatch =
                                    matchedSeatIds.has(seat.id) ||
                                    matchedWcIds.has(wc.id) ||
                                    (wc.parentType === 'LINE' &&
                                      matchedLineIds.has(wc.parentId));
                                  const isDispatchEligible =
                                    isDispatchMode &&
                                    dispatchHasActiveSelection &&
                                    Boolean(dispatchMatchedSeatIds?.has(seat.id));
                                  const isDimmed =
                                    (hasActiveHighlightOrFilter && !isMatch) ||
                                    (isDispatchMode &&
                                      dispatchHasActiveSelection &&
                                      !isDispatchEligible);

                                  const transferEndpoint =
                                    activeTransfer?.fromSeatId === seat.id
                                      ? 'SOURCE'
                                      : activeTransfer?.toSeatId === seat.id
                                      ? 'DEST'
                                      : null;

                                  return (
                                    <div key={seat.id} className="pointer-events-auto">
                                      <SeatCard
                                        seat={seat}
                                        worker={worker}
                                        machine={machine}
                                        zoomTier={zoomTier}
                                        displayMode={displayMode}
                                        motionEnabled={motionEnabled}
                                        isSelected={selectedSeatId === seat.id}
                                        isDimmed={isDimmed}
                                        isSearchMatch={hasActiveHighlightOrFilter && isMatch}
                                        isPulsing={pulsingTargetId === `seat:${seat.id}`}
                                        arrivalPulseKey={arrivalPulseMap[seat.id] ?? 0}
                                        updatePulseKey={updatePulseMap[seat.id] ?? 0}
                                        badgePulseKey={badgePulseMap[seat.id] ?? 0}
                                        resourcePulseKey={resourcePulseMap[seat.id] ?? 0}
                                        isTransferEndpoint={transferEndpoint}
                                        isDispatchMode={isDispatchMode}
                                        isDispatchHighlighted={isDispatchEligible}
                                        dispatchHint={dispatchHintMap?.[seat.id]}
                                        onDropOnSeat={onDropOnSeat}
                                        onSelect={onSelectSeat}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            )
                          )}
                        </div>
                      );
                    })}
                  </>

                {/* Intra-Floor Single Active Bag Transfer Directional SVG Overlay */}
                {showRuntimeLayer &&
                  activeTransfer &&
                  !activeTransfer.isCrossFloor &&
                  activeTransferPositions &&
                  isBoxInViewport(
                    Math.min(activeTransferPositions.fromPos.x, activeTransferPositions.toPos.x) -
                      40,
                    Math.min(activeTransferPositions.fromPos.y, activeTransferPositions.toPos.y) -
                      80,
                    Math.abs(activeTransferPositions.toPos.x - activeTransferPositions.fromPos.x) +
                      120,
                    Math.abs(activeTransferPositions.toPos.y - activeTransferPositions.fromPos.y) +
                      120
                  ) && (
                    <BagTransferOverlay
                      transfer={activeTransfer}
                      fromPos={activeTransferPositions.fromPos}
                      toPos={activeTransferPositions.toPos}
                      motionEnabled={motionEnabled}
                    />
                  )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Top-Left: Active Floor, Mode & Semantic Zoom Tier */}
          {uiMode === 'MINIMAL' ? (
            <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 z-20">
              <div className="pointer-events-auto bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md px-2.5 py-1 shadow-xs flex items-center gap-2 text-[11px]">
                {activeFloor && (
                  <>
                    <span className="font-mono-tabular font-bold text-slate-900">
                      {activeFloor.shortLabel}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                  </>
                )}
                {isDispatchMode && (
                  <>
                    <span className="font-semibold text-emerald-700">Điều phối</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                  </>
                )}
                <span className="text-slate-600">{getSemanticZoomLabel(zoomTier)}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-mono-tabular text-slate-700">{Math.round(scale * 100)}%</span>
              </div>
            </div>
          ) : (
            <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5 z-20">
              <div className="pointer-events-auto bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md px-3 py-1.5 shadow-xs flex items-center gap-2.5 text-xs">
                {activeFloor && (
                  <>
                    <span className="font-mono-tabular font-bold text-blue-700">
                      {activeFloor.shortLabel}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">|</span>
                  </>
                )}
                {isDispatchMode && (
                  <>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-semibold text-[10px]">
                      Điều phối
                    </span>
                    <span className="text-slate-300" aria-hidden="true">|</span>
                  </>
                )}
                <span className="text-slate-500 hidden md:inline">Mức:</span>
                <span className="font-semibold text-slate-900">
                  {getSemanticZoomLabel(zoomTier)}
                </span>
                <span className="text-slate-300" aria-hidden="true">|</span>
                <span className="font-mono-tabular text-slate-700">{Math.round(scale * 100)}%</span>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
                <span className="font-mono-tabular text-[11px] text-slate-500 hidden sm:inline">
                  {renderedSeatCount}/{seats.length} Seat
                </span>
              </div>
            </div>
          )}

          {/* Vertical Floating Floor Switcher */}
          {uiMode === 'MINIMAL' ? (
            buildingFloors.length > 1 && (
              <nav
                aria-label="Chọn tầng nhà máy"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute left-3 top-12 z-20 flex flex-col bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md shadow-sm overflow-hidden w-12 select-none"
              >
                <button
                  type="button"
                  onClick={onSelectBuildingOverview}
                  title={`Tổng quan ${activeBuilding?.code ?? 'Tòa nhà'}`}
                  className="py-1.5 border-b border-slate-200 flex items-center justify-center text-[10px] font-mono-tabular font-semibold transition-colors bg-slate-50 text-slate-600 hover:bg-slate-100"
                >
                  <Layers className="w-3.5 h-3.5" />
                </button>
                <div className="divide-y divide-slate-100">
                  {[...buildingFloors]
                    .sort((a, b) => b.levelIndex - a.levelIndex)
                    .map((floor) => {
                      const isActive =
                        physicalViewMode === 'FLOOR_LAYOUT' && activeFloor?.id === floor.id;
                      const bags = bagCountByFloor[floor.id] ?? 0;
                      const seatsOnFloor = seatCountByFloor[floor.id] ?? 0;
                      return (
                        <button
                          key={floor.id}
                          type="button"
                          onClick={() => onSelectFloor(floor.id, activeBuilding?.id)}
                          title={`${floor.name} · ${seatsOnFloor} Seat · ${bags} Bag`}
                          className={`w-full py-1.5 px-1 flex flex-col items-center justify-center transition-colors ${
                            isActive
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-[11px] font-mono-tabular font-bold leading-tight">
                            {floor.shortLabel}
                          </span>
                          <span
                            className={`text-[9px] font-mono-tabular leading-tight ${
                              isActive ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            {bags}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </nav>
            )
          ) : (
            <FloorSwitcherOverlay
              building={activeBuilding}
              floors={buildingFloors}
              activeFloorId={activeFloor?.id ?? null}
              physicalViewMode={physicalViewMode}
              bagCountByFloor={bagCountByFloor}
              seatCountByFloor={seatCountByFloor}
              activeTransfer={activeTransfer}
              onSelectFloor={(fId) => onSelectFloor(fId, activeBuilding?.id)}
              onSelectBuildingOverview={onSelectBuildingOverview}
            />
          )}

          {/* Non-intrusive Cross-Floor Transfer Notice */}
          {activeTransfer?.isCrossFloor && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-14 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur-xs border border-amber-300 rounded-md px-3 py-1.5 shadow-sm flex items-center gap-3 text-xs"
            >
              <span className="font-mono-tabular font-semibold text-amber-800">
                {activeTransfer.bagCode}
              </span>
              <span className="text-slate-700">
                {activeTransfer.fromBuildingCode} · {activeTransfer.fromFloorCode} (
                {activeTransfer.fromSeatCode}) → {activeTransfer.toBuildingCode} ·{' '}
                {activeTransfer.toFloorCode} ({activeTransfer.toSeatCode})
              </span>
              {activeTransfer.toFloorId && activeTransfer.toFloorId !== activeFloor?.id && (
                <button
                  type="button"
                  onClick={() => onJumpToTransferDest(activeTransfer)}
                  className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-medium whitespace-nowrap"
                >
                  Tới tầng đích
                </button>
              )}
            </div>
          )}

          {/* Top-Right: Canvas Display Controls */}
          {uiMode === 'MINIMAL' ? (
            <div
              ref={displayMenuRef}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 right-3 z-30"
            >
              <button
                type="button"
                onClick={() => setDisplayMenuOpen((v) => !v)}
                aria-expanded={displayMenuOpen}
                className={`flex items-center gap-2 h-8 px-3 rounded-md border text-xs font-medium shadow-xs transition-colors whitespace-nowrap ${
                  displayMenuOpen
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white/95 backdrop-blur-xs border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Hiển thị ·{' '}
                  {displayMode === 'EXECUTION_STATUS'
                    ? 'Thực thi'
                    : displayMode === 'BAG_WORKLOAD'
                    ? 'Tải Bag'
                    : 'Vật lý'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>

              {displayMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-72 bg-white border border-slate-200 rounded-lg shadow-lg p-3 space-y-3 text-xs">
                  {/* Display Mode */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Chế độ hiển thị mặt bằng
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {(
                        [
                          { id: 'EXECUTION_STATUS', label: 'Trạng thái thực thi' },
                          { id: 'BAG_WORKLOAD', label: 'Tải lượng Bag' },
                          { id: 'PHYSICAL_LAYOUT', label: 'Mặt bằng vật lý' },
                        ] as { id: DisplayMode; label: string }[]
                      ).map((dm) => (
                        <button
                          key={dm.id}
                          type="button"
                          onClick={() => onChangeDisplayMode(dm.id)}
                          className={`w-full px-2.5 py-1.5 rounded text-left text-xs font-medium transition-colors flex items-center justify-between ${
                            displayMode === dm.id
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                          }`}
                        >
                          <span>{dm.label}</span>
                          {displayMode === dm.id && (
                            <span className="text-[10px] font-mono-tabular text-blue-600">Đang chọn</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-100" />

                  {/* Semantic Level */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-500">Mức ngữ nghĩa</span>
                      <span className="font-mono-tabular text-slate-700">
                        {getSemanticZoomLabel(zoomTier)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onChangePhysicalViewMode('SITE_OVERVIEW');
                          setDisplayMenuOpen(false);
                        }}
                        className="px-2 py-1 rounded text-[11px] font-medium border bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Tổng quan Site
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectBuildingOverview();
                          setDisplayMenuOpen(false);
                        }}
                        className="px-2 py-1 rounded text-[11px] font-medium border bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Tòa nhà
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChangePhysicalViewMode('FLOOR_LAYOUT');
                          fitView();
                          setDisplayMenuOpen(false);
                        }}
                        className="px-2 py-1 rounded text-[11px] font-medium border bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Fit Mặt bằng tầng
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChangePhysicalViewMode('FLOOR_LAYOUT');
                          triggerSmoothCamera();
                          setScale(1.15);
                          setDisplayMenuOpen(false);
                        }}
                        className="px-2 py-1 rounded text-[11px] font-medium border bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Chi tiết Seat (115%)
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-slate-100" />

                  {/* Layer Visibility */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Lớp hiển thị (Layers)
                    </div>
                    <div className="space-y-1">
                      <label className="flex items-center justify-between px-1.5 py-1 rounded hover:bg-slate-50 cursor-pointer">
                        <span className="text-slate-700">Mặt bằng vật lý</span>
                        <input
                          type="checkbox"
                          checked={showPhysicalLayer}
                          onChange={(e) => setShowPhysicalLayer(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                      </label>
                      <label className="flex items-center justify-between px-1.5 py-1 rounded hover:bg-slate-50 cursor-pointer">
                        <span className="text-slate-700">Khung Line / Workcenter</span>
                        <input
                          type="checkbox"
                          checked={showResourceLayer}
                          onChange={(e) => setShowResourceLayer(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                      </label>
                      <label className="flex items-center justify-between px-1.5 py-1 rounded hover:bg-slate-50 cursor-pointer">
                        <span className="text-slate-700">Seat / Worker / Bag</span>
                        <input
                          type="checkbox"
                          checked={showRuntimeLayer}
                          onChange={(e) => setShowRuntimeLayer(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="border-t border-slate-100" />

                  {/* Heatmap Toggle */}
                  <label className="flex items-center justify-between px-1.5 py-1 rounded hover:bg-slate-50 cursor-pointer">
                    <span className="flex items-center gap-1.5 text-slate-800 font-medium">
                      <Flame className="w-3.5 h-3.5 text-amber-600" />
                      Heatmap mật độ Bag (Demo)
                    </span>
                    <input
                      type="checkbox"
                      checked={effectiveHeatmapVisible}
                      onChange={(e) => setShowWcHeatmap(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                  </label>
                </div>
              )}
            </div>
          ) : (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 right-3 flex flex-wrap items-center justify-end gap-2 z-20"
            >
              {/* Display Mode Switcher */}
              <div
                role="group"
                aria-label="Chế độ hiển thị mặt bằng CAD"
                className="flex items-center p-0.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => onChangeDisplayMode('EXECUTION_STATUS')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    displayMode === 'EXECUTION_STATUS'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Trạng thái thực thi
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDisplayMode('BAG_WORKLOAD')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    displayMode === 'BAG_WORKLOAD'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Tải lượng Bag
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDisplayMode('PHYSICAL_LAYOUT')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    displayMode === 'PHYSICAL_LAYOUT'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Mặt bằng vật lý
                </button>
              </div>

              {/* 3-Layer Visibility & Heatmap WC Toggles */}
              <div className="hidden xl:flex items-center gap-1 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md px-2 py-1 shadow-xs text-[11px]">
                <Layers className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
                <button
                  type="button"
                  onClick={() => setShowPhysicalLayer((v) => !v)}
                  className={`px-1.5 py-0.5 rounded transition-colors ${
                    showPhysicalLayer
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Mặt bằng
                </button>
                <button
                  type="button"
                  onClick={() => setShowResourceLayer((v) => !v)}
                  className={`px-1.5 py-0.5 rounded transition-colors ${
                    showResourceLayer
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Line/WC
                </button>
                <button
                  type="button"
                  onClick={() => setShowRuntimeLayer((v) => !v)}
                  className={`px-1.5 py-0.5 rounded transition-colors ${
                    showRuntimeLayer
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Seat/Bag
                </button>
                <div className="w-px h-3.5 bg-slate-200 mx-0.5" />
                <button
                  type="button"
                  onClick={() => setShowWcHeatmap((v) => !v)}
                  title="Bật/tắt Heatmap mật độ Bag theo Workcenter (cấu hình demo)"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors ${
                    effectiveHeatmapVisible
                      ? 'bg-amber-50 text-amber-800 font-medium border border-amber-200/80'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>Heatmap WC</span>
                </button>
              </div>
            </div>
          )}

          {/* Bottom-Left: Collapsible Live Activity Feed + Zoom Controls + Legends */}
          <div className="absolute bottom-3 left-3 flex flex-col items-start gap-2 z-20">
            <LiveActivityFeed
              events={activityEvents}
              motionEnabled={motionEnabled}
              isSimulationPlaying={isSimulationPlaying}
              onFocusEvent={onFocusActivityEvent}
            />

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => adjustZoom(-0.15)}
                  title="Thu nhỏ"
                  aria-label="Thu nhỏ"
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-700"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustZoom(0.15)}
                  title="Phóng to"
                  aria-label="Phóng to"
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-200 mx-0.5" />
                <button
                  type="button"
                  onClick={fitView}
                  title="Fit toàn bộ mặt bằng (Fit View)"
                  className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 text-xs font-medium text-slate-700 whitespace-nowrap"
                >
                  <Maximize className="w-3.5 h-3.5" />
                  <span>Fit View</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerSmoothCamera();
                    setScale(1);
                    setPan({ x: 24, y: 24 });
                  }}
                  title="Xem ở tỷ lệ 100%"
                  aria-label="Xem ở tỷ lệ 100%"
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {(displayMode === 'BAG_WORKLOAD' || effectiveHeatmapVisible) && (
                <div className="hidden md:flex items-center gap-2.5 bg-white/95 border border-slate-200 rounded-md px-3 py-1.5 text-[11px] font-mono-tabular text-slate-700 shadow-xs">
                  {displayMode === 'BAG_WORKLOAD' && (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> 0
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> 1–3
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> 4–10
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> 11+
                      </span>
                    </>
                  )}
                  {effectiveHeatmapVisible && (
                    <>
                      {displayMode === 'BAG_WORKLOAD' && (
                        <span className="text-slate-300" aria-hidden="true">|</span>
                      )}
                      <span className="font-sans text-slate-500">Heatmap WC (Demo):</span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-sky-300/60 border border-sky-500/50" />{' '}
                        1–14
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-300/70 border border-amber-500/60" />{' '}
                        15–28
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-red-300/75 border border-red-500/60" />{' '}
                        29+
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bottom-Right: Dedicated Per-Floor Minimap (Collapsible in MINIMAL mode) */}
          {uiMode === 'MINIMAL' && !minimapOpen ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMinimapOpen(true);
              }}
              className="absolute bottom-3 right-3 z-20 hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md shadow-xs text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <MapIcon className="w-3.5 h-3.5 text-slate-500" />
              <span>Minimap</span>
            </button>
          ) : (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md p-2 shadow-sm z-20 hidden sm:block"
            >
              <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1 gap-2">
                <span className="font-medium">Minimap</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-tabular">
                    {activeFloor ? `${activeBuilding?.code} · ${activeFloor.shortLabel}` : 'Floor'}
                  </span>
                  {uiMode === 'MINIMAL' && (
                    <button
                      type="button"
                      onClick={() => setMinimapOpen(false)}
                      aria-label="Thu gọn Minimap"
                      className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div
                onClick={handleMinimapClick}
                style={{ width: minimapW, height: minimapH }}
                className="relative bg-slate-50 border border-slate-200 rounded-xs overflow-hidden cursor-crosshair"
              >
                <MinimapCanvasBackdrop
                  width={minimapW}
                  height={minimapH}
                  miniScale={miniScale}
                  canvasWidth={canvasWidth}
                  canvasHeight={canvasHeight}
                  activeFloorLayout={activeFloorLayout}
                  lines={lines}
                  workcenters={workcenters}
                  seats={seats}
                  displayMode={displayMode}
                  wcMap={wcMap}
                />

                <div
                  style={{
                    left: Math.max(0, vpLeft),
                    top: Math.max(0, vpTop),
                    width: Math.min(minimapW, Math.max(12, vpWidth)),
                    height: Math.min(minimapH, Math.max(10, vpHeight)),
                  }}
                  className="absolute border-[1.5px] border-blue-600 bg-blue-500/10 pointer-events-none"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
