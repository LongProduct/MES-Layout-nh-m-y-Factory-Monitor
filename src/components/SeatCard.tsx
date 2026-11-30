import React, { useState } from 'react';
import { Cog, Plus, UserPlus } from 'lucide-react';
import {
  DisplayMode,
  Machine,
  Seat,
  SemanticZoomTier,
  Worker,
} from '../types/mes';
import {
  formatElapsed,
  getBagWorkloadVisual,
  getSeatStatusVisual,
} from '../utils/vietnameseSearch';
import { MachineIllustration2D, WorkerAvatar } from './ResourceVisuals';

interface SeatCardProps {
  seat: Seat;
  worker: Worker | undefined;
  machine: Machine | undefined;
  zoomTier: SemanticZoomTier;
  displayMode: DisplayMode;
  motionEnabled: boolean;
  isSelected: boolean;
  isDimmed: boolean;
  isSearchMatch: boolean;
  isPulsing: boolean;
  arrivalPulseKey?: number;
  updatePulseKey?: number;
  badgePulseKey?: number;
  resourcePulseKey?: number;
  isTransferEndpoint?: 'SOURCE' | 'DEST' | null;
  isDispatchMode?: boolean;
  isDispatchHighlighted?: boolean;
  dispatchHint?: string;
  onDropOnSeat?: (seat: Seat, e: React.DragEvent<HTMLDivElement>) => void;
  onSelect: (seat: Seat) => void;
}

/**
 * CAD 2D Physical Seat Node (44x44px) placed at exact floorplan coordinates.
 * Renders:
 * - HUMAN_ONLY: Worker Avatar, Employee Code, Status, Bag Count
 * - HUMAN_MACHINE: 2D Machine Illustration (primary), Machine Code, Worker Runtime Overlay, Status, Bag Count
 * - Empty Seat: Placeholder + Quick Assign trigger in Dispatch Mode
 */
export const SeatCard: React.FC<SeatCardProps> = React.memo(({
  seat,
  worker,
  machine,
  zoomTier,
  displayMode,
  motionEnabled,
  isSelected,
  isDimmed,
  isSearchMatch,
  isPulsing,
  arrivalPulseKey = 0,
  updatePulseKey = 0,
  badgePulseKey = 0,
  resourcePulseKey = 0,
  isTransferEndpoint = null,
  isDispatchMode = false,
  isDispatchHighlighted = false,
  dispatchHint,
  onDropOnSeat,
  onSelect,
}) => {
  const [hovered, setHovered] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const { visual, primaryBag, hasMixedUnverifiedRule } = getSeatStatusVisual(seat.bags);
  const workloadVisual = getBagWorkloadVisual(seat.bags.length);

  const isInactiveConfig = seat.configStatus === 'INACTIVE';
  const isDraftConfig = seat.configStatus === 'DRAFT';
  const isMachineMode = seat.executionMode === 'HUMAN_MACHINE';
  const isEmptyResource = isMachineMode ? !machine : !worker;

  const elapsedSeconds = primaryBag
    ? primaryBag.status === 'PAUSE'
      ? primaryBag.pauseSeconds
      : primaryBag.status === 'PENDING'
      ? primaryBag.pendingSeconds
      : primaryBag.onSetupSeconds
    : 0;

  const effectiveStatus = !hasMixedUnverifiedRule && primaryBag ? primaryBag.status : null;
  const isSeatLevelZoom = zoomTier === 'LINE_WC' || zoomTier === 'SEAT_DETAIL';
  const allowSeatMotion = motionEnabled && isSeatLevelZoom && !isInactiveConfig;
  const isExecutionModeDisplay = displayMode === 'EXECUTION_STATUS';

  // Verified Motion Rules
  const showOnPulse = allowSeatMotion && isExecutionModeDisplay && effectiveStatus === 'ON';
  const showSetupDash = allowSeatMotion && isExecutionModeDisplay && effectiveStatus === 'SETUP';
  const showMachineGear =
    allowSeatMotion &&
    isExecutionModeDisplay &&
    isMachineMode &&
    effectiveStatus === 'ON';
  const showInArrival = motionEnabled && !isInactiveConfig && arrivalPulseKey > 0;
  const showDestHighlight = isTransferEndpoint === 'DEST';

  // Color tokens per active Display Mode & Dispatch Highlight
  const borderColor = isInactiveConfig
    ? '#CBD5E1'
    : isDragOver
    ? '#0284C7'
    : isSelected
    ? '#1D4ED8'
    : isDispatchHighlighted
    ? '#059669'
    : showDestHighlight
    ? '#EAB308'
    : isEmptyResource
    ? '#94A3B8'
    : displayMode === 'PHYSICAL_LAYOUT'
    ? '#64748B'
    : displayMode === 'BAG_WORKLOAD'
    ? workloadVisual.borderColor
    : visual.borderColor;

  const dotColor = isInactiveConfig
    ? '#94A3B8'
    : displayMode === 'PHYSICAL_LAYOUT'
    ? '#475569'
    : displayMode === 'BAG_WORKLOAD'
    ? workloadVisual.dotColor
    : visual.dotColor;

  const nodeBg = isEmptyResource
    ? isDispatchMode
      ? '#F0F9FF'
      : '#F8FAFC'
    : displayMode === 'BAG_WORKLOAD' && !isInactiveConfig
    ? workloadVisual.bgColor
    : '#FFFFFF';

  const shortSuffix = seat.code.split('_').pop() ?? seat.code;
  const primaryResourceCode = isMachineMode
    ? machine?.assetCode ?? shortSuffix
    : worker?.code ?? shortSuffix;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Seat ${seat.code} - ${
        displayMode === 'BAG_WORKLOAD' ? workloadVisual.label : visual.label
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(seat);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onSelect(seat);
        }
      }}
      onDragOver={(e) => {
        if (!isDispatchMode || isInactiveConfig) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={() => {
        if (isDragOver) setIsDragOver(false);
      }}
      onDrop={(e) => {
        if (!isDispatchMode || isInactiveConfig) return;
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        onDropOnSeat?.(seat, e);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        left: seat.x,
        top: seat.y,
        width: 44,
        height: 44,
        opacity: isDimmed ? 0.2 : isInactiveConfig ? 0.55 : 1,
      }}
      className={`absolute flex items-center justify-center select-none cursor-pointer transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-blue-600 ${
        isSelected || showDestHighlight || isDragOver
          ? 'z-30'
          : isPulsing
          ? 'z-40'
          : hovered
          ? 'z-30'
          : isDispatchHighlighted
          ? 'z-20'
          : 'z-10'
      }`}
    >
      {/* TIER 1: SITE_OVERVIEW (Aggregate zoom: compact marker, no continuous animations) */}
      {zoomTier === 'SITE_OVERVIEW' && (
        <div
          style={{
            borderColor,
            backgroundColor: isEmptyResource ? '#E2E8F0' : dotColor,
          }}
          className={`w-6 h-6 ${
            isMachineMode ? 'rounded-md' : 'rounded-full'
          } border-2 shadow-xs flex items-center justify-center transition-[border-color,background-color,transform] duration-300 ${
            motionEnabled ? 'hover:scale-110' : ''
          } ${isPulsing ? 'animate-search-pulse-twice' : ''} ${
            isSelected || showDestHighlight
              ? 'ring-3 ring-blue-600/35'
              : isDispatchHighlighted
              ? 'ring-3 ring-emerald-500/50'
              : ''
          }`}
        >
          {displayMode === 'BAG_WORKLOAD' && seat.bags.length > 0 && (
            <span className="text-[10px] font-mono-tabular font-bold text-white leading-none">
              {seat.bags.length}
            </span>
          )}
        </div>
      )}

      {/* TIER 2: UNIT_OVERVIEW (36x36 icon node with Worker Avatar / 2D Machine Illustration) */}
      {zoomTier === 'UNIT_OVERVIEW' && (
        <div
          style={{ borderColor, backgroundColor: nodeBg }}
          className={`relative w-9 h-9 ${
            isMachineMode ? 'rounded-lg' : 'rounded-full'
          } border-2 flex items-center justify-center shadow-xs transition-[border-color,background-color,transform,box-shadow] duration-300 ${
            motionEnabled ? 'hover:scale-[1.08]' : ''
          } ${isDraftConfig || isEmptyResource ? 'border-dashed' : ''} ${
            isSelected
              ? 'ring-3 ring-blue-600/30'
              : isDragOver
              ? 'ring-3 ring-sky-500/60 scale-110'
              : isDispatchHighlighted
              ? 'ring-3 ring-emerald-500/50'
              : showDestHighlight
              ? 'ring-3 ring-yellow-400/70'
              : ''
          } ${
            isPulsing
              ? 'animate-search-pulse-twice'
              : isSearchMatch
              ? 'ring-2 ring-yellow-400'
              : ''
          }`}
        >
          {isEmptyResource ? (
            isDispatchMode ? (
              <Plus className="w-4 h-4 text-sky-600" />
            ) : (
              <UserPlus className="w-3.5 h-3.5 text-slate-400" />
            )
          ) : isMachineMode ? (
            <MachineIllustration2D
              machine={machine}
              hintText={`${wcHint(seat)}`}
              isRunning={effectiveStatus === 'ON'}
              isSetup={effectiveStatus === 'SETUP'}
              className="w-5 h-5"
            />
          ) : worker ? (
            <WorkerAvatar worker={worker} size="md" />
          ) : null}

          {/* Status Dot */}
          <span
            style={{ backgroundColor: dotColor }}
            className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 rounded-full border border-white transition-colors duration-300"
          />

          {/* HUMAN_MACHINE Worker Runtime Overlay */}
          {isMachineMode && worker && (
            <span className="absolute -top-1 -right-1">
              <WorkerAvatar worker={worker} size="xs" className="shadow-2xs border-white" />
            </span>
          )}

          {/* Bag Count Indicator */}
          {displayMode !== 'PHYSICAL_LAYOUT' && (seat.bags.length > 0 || !isEmptyResource) && (
            <span
              key={`u-badge-${badgePulseKey}`}
              style={{
                backgroundColor:
                  seat.bags.length === 0
                    ? '#94A3B8'
                    : displayMode === 'BAG_WORKLOAD'
                    ? workloadVisual.dotColor
                    : '#0F172A',
              }}
              className={`absolute -bottom-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono-tabular font-bold text-white flex items-center justify-center border border-white transition-colors duration-300 ${
                badgePulseKey > 0 && motionEnabled ? 'mes-anim-badge-pop' : ''
              }`}
            >
              {seat.bags.length}
            </span>
          )}
        </div>
      )}

      {/* TIER 3 & TIER 4: LINE_WC & SEAT_DETAIL (44x44 CAD Physical Seat Node) */}
      {(zoomTier === 'LINE_WC' || zoomTier === 'SEAT_DETAIL') && (
        <div className="relative w-10 h-10 flex items-center justify-center">
          {/* ON: Subtle green breathing pulse ring behind node */}
          {showOnPulse && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                isMachineMode ? 'rounded-lg' : 'rounded-full'
              } border-2 border-green-500/70 mes-anim-on-pulse`}
            />
          )}

          {/* IN: Single-shot yellow arrival highlight halo when receiving a Bag */}
          {showInArrival && (
            <span
              key={`in-arr-${arrivalPulseKey}`}
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                isMachineMode ? 'rounded-lg' : 'rounded-full'
              } border-2 border-yellow-400 bg-yellow-300/20 mes-anim-in-once`}
            />
          )}

          {/* Dispatch Target Halo */}
          {isDispatchHighlighted && !isSelected && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-1 ${
                isMachineMode ? 'rounded-xl' : 'rounded-full'
              } border-2 border-emerald-500/80 bg-emerald-400/10`}
            />
          )}

          {/* SETUP: Animated rotating dashed SVG border */}
          {showSetupDash && (
            <svg
              aria-hidden="true"
              viewBox="0 0 44 44"
              className="pointer-events-none absolute -inset-0.5 w-[44px] h-[44px]"
            >
              {isMachineMode ? (
                <rect
                  x="2"
                  y="2"
                  width="40"
                  height="40"
                  rx="8"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  className="mes-anim-setup-dash"
                />
              ) : (
                <circle
                  cx="22"
                  cy="22"
                  r="20"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  className="mes-anim-setup-dash"
                />
              )}
            </svg>
          )}

          {/* Core 40x40 Physical Seat Node: Circle for Worker, Rounded-lg Station for Machine */}
          <div
            key={updatePulseKey > 0 && motionEnabled ? `upd-${updatePulseKey}` : 'stable'}
            style={{
              borderColor: showSetupDash ? 'transparent' : borderColor,
              backgroundColor: showDestHighlight ? '#FEFCE8' : nodeBg,
            }}
            className={`relative w-10 h-10 ${
              isMachineMode ? 'rounded-lg' : 'rounded-full'
            } border-2 flex flex-col items-center justify-center shadow-xs transition-[border-color,background-color,transform,box-shadow] duration-300 ease-out ${
              motionEnabled ? 'hover:scale-[1.07]' : ''
            } ${isDraftConfig || isEmptyResource ? 'border-dashed' : ''} ${
              isSelected
                ? 'ring-3 ring-blue-600/35'
                : isDragOver
                ? 'ring-3 ring-sky-500/70 scale-105 bg-sky-50'
                : showDestHighlight
                ? 'ring-3 ring-yellow-400/75'
                : ''
            } ${
              updatePulseKey > 0 && motionEnabled && !isPulsing ? 'mes-anim-seat-updated' : ''
            } ${
              isPulsing
                ? 'animate-search-pulse-twice'
                : isSearchMatch
                ? 'ring-2 ring-yellow-400'
                : ''
            }`}
          >
            {/* Visual Content: Empty Placeholder vs Machine 2D Illustration vs Worker Avatar */}
            {isEmptyResource ? (
              <div className="flex flex-col items-center justify-center">
                {isDispatchMode ? (
                  <>
                    <Plus className="w-3.5 h-3.5 text-sky-600" />
                    <span className="text-[7px] font-semibold text-sky-700 leading-none mt-0.5">
                      Gán
                    </span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[7px] font-mono-tabular text-slate-400 leading-none mt-0.5">
                      Trống
                    </span>
                  </>
                )}
              </div>
            ) : isMachineMode ? (
              <div className="relative flex items-center justify-center">
                <MachineIllustration2D
                  machine={machine}
                  hintText={wcHint(seat)}
                  isRunning={effectiveStatus === 'ON'}
                  isSetup={effectiveStatus === 'SETUP'}
                  className="w-[22px] h-[22px]"
                />
                {showMachineGear && (
                  <Cog
                    aria-hidden="true"
                    className="w-2.5 h-2.5 text-green-600 absolute -right-2 -bottom-1 bg-white rounded-full mes-anim-gear-spin"
                  />
                )}
              </div>
            ) : worker ? (
              <WorkerAvatar worker={worker} size="md" />
            ) : null}

            {/* Status Dot (top-left) */}
            <span
              style={{ backgroundColor: dotColor }}
              className="absolute -top-0.5 -left-0.5 w-3 h-3 rounded-full border-[1.5px] border-white transition-colors duration-300"
            />

            {/* HUMAN_MACHINE Worker Runtime Overlay (top-right avatar) */}
            {isMachineMode && worker && (
              <span
                key={`res-${worker.id}-${resourcePulseKey}`}
                title={`Worker Runtime Overlay: ${worker.code} · ${worker.fullName}`}
                className={`absolute -top-1.5 -right-1.5 rounded-full shadow-xs ${
                  resourcePulseKey > 0 && motionEnabled ? 'mes-anim-avatar-enter' : ''
                }`}
              >
                <WorkerAvatar worker={worker} size="xs" className="border-white" />
              </span>
            )}

            {/* Non-machine Worker assignment pulse indicator */}
            {!isMachineMode && resourcePulseKey > 0 && worker && (
              <span
                key={`hres-${worker.id}-${resourcePulseKey}`}
                aria-hidden="true"
                className={`pointer-events-none absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-blue-600 border border-white ${
                  motionEnabled ? 'mes-anim-avatar-enter' : ''
                }`}
              />
            )}

            {/* Bag Count Badge (bottom-right) */}
            {displayMode !== 'PHYSICAL_LAYOUT' && (
              <span
                key={`badge-${badgePulseKey}`}
                style={{
                  backgroundColor:
                    seat.bags.length === 0
                      ? '#94A3B8'
                      : displayMode === 'BAG_WORKLOAD'
                      ? workloadVisual.dotColor
                      : '#0F172A',
                }}
                className={`absolute -bottom-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-mono-tabular font-bold text-white flex items-center justify-center border border-white transition-colors duration-300 ${
                  badgePulseKey > 0 && motionEnabled ? 'mes-anim-badge-pop' : ''
                }`}
              >
                {seat.bags.length}
              </span>
            )}
          </div>

          {/* LINE_WC Compact Code Pill (Employee Code / Machine Code) */}
          {zoomTier === 'LINE_WC' && !isEmptyResource && (
            <div className="pointer-events-none absolute top-[41px] left-1/2 -translate-x-1/2 whitespace-nowrap px-1 py-px rounded bg-white/95 border border-slate-200/90 text-[8px] font-mono-tabular font-semibold text-slate-700 leading-none shadow-2xs">
              {primaryResourceCode}
            </div>
          )}

          {/* SEAT_DETAIL Micro-Callout Tag (at deep zoom >= 118%) */}
          {zoomTier === 'SEAT_DETAIL' && displayMode !== 'PHYSICAL_LAYOUT' && (
            <div className="pointer-events-none absolute top-full mt-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-white/95 border border-slate-200 shadow-xs text-[9px] font-mono-tabular text-slate-800 flex items-center gap-1">
              <span className="font-semibold">
                {primaryResourceCode}
                {isMachineMode && worker ? `+${worker.code.replace('SVG-', '')}` : ''}
              </span>
              {primaryBag && (
                <>
                  <span className="text-slate-300">·</span>
                  <span
                    style={{ color: visual.textColor }}
                    className="font-semibold transition-colors duration-300"
                  >
                    {visual.shortLabel}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="inline-block min-w-[34px] text-right">
                    {formatElapsed(elapsedSeconds)}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Hover Tooltip: Resource Identity, Execution Status, Bag Info, Elapsed Time */}
      {hovered && (
        <div
          role="tooltip"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 p-2.5 rounded-md bg-slate-900 text-white text-[11px] shadow-lg z-50 ${
            motionEnabled ? 'mes-anim-tooltip-enter' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-mono-tabular font-semibold border-b border-slate-700 pb-1 mb-1.5">
            <span className="truncate">{seat.code}</span>
            <span style={{ color: visual.dotColor }} className="shrink-0">
              {visual.shortLabel}
            </span>
          </div>

          <div className="space-y-1 text-slate-200">
            {isMachineMode ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 shrink-0">Máy:</span>
                  <span className="truncate text-right font-medium flex items-center gap-1.5">
                    {machine ? (
                      <>
                        <span className="font-mono-tabular text-sky-300">{machine.assetCode}</span>
                        <span className="truncate text-slate-300">· {machine.machineGroup}</span>
                      </>
                    ) : (
                      <span className="text-amber-300">Chưa gán máy (1:1)</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 shrink-0">Vận hành:</span>
                  <span className="truncate text-right flex items-center gap-1.5">
                    {worker ? (
                      <>
                        <WorkerAvatar worker={worker} size="xs" />
                        <span>
                          {worker.code} · {worker.fullName}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400">Chưa có overlay</span>
                    )}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 shrink-0">Công nhân:</span>
                <span className="truncate text-right font-medium flex items-center gap-1.5">
                  {worker ? (
                    <>
                      <WorkerAvatar worker={worker} size="xs" />
                      <span>
                        {worker.code} · {worker.fullName}
                      </span>
                    </>
                  ) : (
                    <span className="text-amber-300">Chưa gán nhân sự</span>
                  )}
                </span>
              </div>
            )}

            <div className="flex justify-between gap-2">
              <span className="text-slate-400 shrink-0">Bag:</span>
              <span className="font-mono-tabular text-right">
                {primaryBag ? `${primaryBag.code} (${seat.bags.length} Bag)` : '0 Bag'}
              </span>
            </div>

            <div className="flex justify-between gap-2">
              <span className="text-slate-400 shrink-0">Thời gian:</span>
              <span className="font-mono-tabular inline-block min-w-[56px] text-right">
                {primaryBag ? formatElapsed(elapsedSeconds) : '—'}
              </span>
            </div>

            {isDispatchMode && dispatchHint && (
              <div
                className={`mt-1.5 pt-1.5 border-t border-slate-700 text-[10px] leading-snug ${
                  isDispatchHighlighted ? 'text-emerald-300' : 'text-slate-300'
                }`}
              >
                {dispatchHint}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

function wcHint(seat: Seat): string {
  return `${seat.code} ${seat.name}`;
}
