import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import { Machine, ProductionLine, Seat, Workcenter, Worker } from '../types/mes';
import { getSeatStatusVisual } from '../utils/vietnameseSearch';

interface KpiOverviewBarProps {
  lines: ProductionLine[];
  workcenters: Workcenter[];
  seats: Seat[];
  workers: Worker[];
  machines: Machine[];
  isEmptyScenario: boolean;
  motionEnabled: boolean;
}

const AnimatedCount: React.FC<{ value: number; motionEnabled: boolean }> = ({
  value,
  motionEnabled,
}) => {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (!motionEnabled || currentRef.current === value) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const start = currentRef.current;
    const diff = value - start;
    const duration = 260;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = Math.round(start + diff * eased);
      currentRef.current = nextVal;
      setDisplay(nextVal);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, motionEnabled]);

  return <>{display}</>;
};

export const KpiOverviewBar: React.FC<KpiOverviewBarProps> = ({
  lines,
  workcenters,
  seats,
  workers,
  machines,
  isEmptyScenario,
  motionEnabled,
}) => {
  const [showConceptAnalytics, setShowConceptAnalytics] = useState(false);

  const effectiveSeats = isEmptyScenario ? [] : seats;
  const effectiveWcs = isEmptyScenario ? [] : workcenters;
  const effectiveLines = isEmptyScenario ? [] : lines;

  // Compute all counts strictly from current filtered scope data
  const activeSeats = effectiveSeats.filter((s) => s.configStatus === 'ACTIVE');
  const statusCounts = {
    ON: 0,
    SETUP: 0,
    IN: 0,
    OFF: 0,
    OUT: 0,
    OTHER: 0,
    EMPTY: 0,
  };

  let totalParentBags = 0;
  let totalChildBags = 0;
  const distinctMoCodes = new Set<string>();

  for (const seat of effectiveSeats) {
    totalParentBags += seat.bags.length;
    for (const bag of seat.bags) {
      totalChildBags += bag.childBags.length;
      distinctMoCodes.add(bag.moCode);
    }

    if (seat.bags.length === 0) {
      statusCounts.EMPTY += 1;
      continue;
    }

    const { primaryBag, hasMixedUnverifiedRule } = getSeatStatusVisual(seat.bags);
    if (!primaryBag || hasMixedUnverifiedRule) {
      statusCounts.OTHER += 1;
    } else if (
      primaryBag.status === 'ON' ||
      primaryBag.status === 'SETUP' ||
      primaryBag.status === 'IN' ||
      primaryBag.status === 'OFF' ||
      primaryBag.status === 'OUT'
    ) {
      statusCounts[primaryBag.status] += 1;
    } else {
      statusCounts.OTHER += 1;
    }
  }

  const standaloneWcsCount = effectiveWcs.filter((w) => w.parentType === 'UNIT').length;
  const workingWorkersCount = isEmptyScenario
    ? 0
    : workers.filter((w) => w.status === 'WORKING').length;
  const availableWorkersCount = isEmptyScenario
    ? 0
    : workers.filter((w) => w.status === 'AVAILABLE' && !w.isAbsentToday).length;
  const runningMachinesCount = isEmptyScenario
    ? 0
    : machines.filter((m) => m.runtimeStatus === 'RUNNING' || m.runtimeStatus === 'SETUP').length;

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-2 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Computed Scope KPIs */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-slate-500">Seat hoạt động</span>
            <span className="text-sm font-semibold font-mono-tabular text-slate-900">
              <AnimatedCount value={statusCounts.ON + statusCounts.SETUP} motionEnabled={motionEnabled} />
              /{activeSeats.length}
            </span>
            <span className="text-[11px] text-slate-400 font-mono-tabular">
              (tổng {effectiveSeats.length})
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-baseline gap-2">
            <span className="text-xs text-slate-500">Khu vực</span>
            <span className="text-sm font-semibold font-mono-tabular text-slate-900">
              {effectiveLines.length} Line · {effectiveWcs.length} WC
            </span>
            {standaloneWcsCount > 0 && (
              <span className="text-[11px] text-slate-500 font-mono-tabular">
                ({standaloneWcsCount} WC ngoài Line)
              </span>
            )}
          </div>

          <div className="h-4 w-px bg-slate-200 hidden md:block" />

          <div className="flex items-baseline gap-2">
            <span className="text-xs text-slate-500">Công nhân</span>
            <span className="text-sm font-semibold font-mono-tabular text-slate-900">
              <AnimatedCount value={workingWorkersCount} motionEnabled={motionEnabled} /> đang làm
            </span>
            <span className="text-[11px] text-slate-500 font-mono-tabular">
              · <AnimatedCount value={availableWorkersCount} motionEnabled={motionEnabled} /> rảnh
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden lg:block" />

          <div className="flex items-baseline gap-2">
            <span className="text-xs text-slate-500">Máy & Bag</span>
            <span className="text-sm font-semibold font-mono-tabular text-slate-900">
              <AnimatedCount value={runningMachinesCount} motionEnabled={motionEnabled} />/{isEmptyScenario ? 0 : machines.length} máy
            </span>
            <span className="text-[11px] text-slate-500 font-mono-tabular">
              · <AnimatedCount value={distinctMoCodes.size} motionEnabled={motionEnabled} /> MO ·{' '}
              <AnimatedCount value={totalParentBags} motionEnabled={motionEnabled} /> Bag mẹ (
              <AnimatedCount value={totalChildBags} motionEnabled={motionEnabled} /> con)
            </span>
          </div>
        </div>

        {/* Status Distribution + UI Concept Analytics Trigger */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-600 font-mono-tabular">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-600" />
              ON <AnimatedCount value={statusCounts.ON} motionEnabled={motionEnabled} />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              SETUP <AnimatedCount value={statusCounts.SETUP} motionEnabled={motionEnabled} />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-yellow-500" />
              IN <AnimatedCount value={statusCounts.IN} motionEnabled={motionEnabled} />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange-600" />
              OFF <AnimatedCount value={statusCounts.OFF} motionEnabled={motionEnabled} />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              OUT <AnimatedCount value={statusCounts.OUT} motionEnabled={motionEnabled} />
            </span>
            {statusCounts.OTHER > 0 && (
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                Khác <AnimatedCount value={statusCounts.OTHER} motionEnabled={motionEnabled} />
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowConceptAnalytics((v) => !v)}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Năng suất (UI Concept)</span>
            {showConceptAnalytics ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Productivity Analytics UI Concept (No invented business formulas) */}
      {showConceptAnalytics && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-6 flex-wrap">
            <div>
              <div className="text-[11px] text-slate-500 mb-1">
                Phân bổ tỷ trọng trạng thái Seat trong phạm vi
              </div>
              <div className="w-72 h-2.5 bg-slate-100 rounded-sm overflow-hidden flex">
                {effectiveSeats.length > 0 ? (
                  <>
                    <div
                      style={{ width: `${(statusCounts.ON / effectiveSeats.length) * 100}%` }}
                      className="bg-green-600 h-full transition-[width] duration-300"
                      title={`ON: ${statusCounts.ON}`}
                    />
                    <div
                      style={{ width: `${(statusCounts.SETUP / effectiveSeats.length) * 100}%` }}
                      className="bg-blue-600 h-full transition-[width] duration-300"
                      title={`SETUP: ${statusCounts.SETUP}`}
                    />
                    <div
                      style={{ width: `${(statusCounts.IN / effectiveSeats.length) * 100}%` }}
                      className="bg-yellow-500 h-full transition-[width] duration-300"
                      title={`IN: ${statusCounts.IN}`}
                    />
                    <div
                      style={{ width: `${(statusCounts.OFF / effectiveSeats.length) * 100}%` }}
                      className="bg-orange-600 h-full transition-[width] duration-300"
                      title={`OFF: ${statusCounts.OFF}`}
                    />
                    <div
                      style={{ width: `${(statusCounts.OUT / effectiveSeats.length) * 100}%` }}
                      className="bg-slate-500 h-full transition-[width] duration-300"
                      title={`OUT: ${statusCounts.OUT}`}
                    />
                  </>
                ) : (
                  <div className="w-full h-full bg-slate-200" />
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 text-slate-500">
              <div>
                <span className="text-[11px] block">Biểu đồ xu hướng ca (UI Concept)</span>
                <div className="flex items-end gap-1 h-5 mt-0.5" aria-hidden="true">
                  <span className="w-1.5 h-2 bg-slate-300 rounded-t-xs" />
                  <span className="w-1.5 h-3.5 bg-slate-300 rounded-t-xs" />
                  <span className="w-1.5 h-4 bg-blue-400 rounded-t-xs" />
                  <span className="w-1.5 h-5 bg-blue-600 rounded-t-xs" />
                  <span className="w-1.5 h-3 bg-slate-300 rounded-t-xs" />
                  <span className="w-1.5 h-4.5 bg-blue-500 rounded-t-xs" />
                </div>
              </div>
            </div>
          </div>

          <span className="text-[11px] text-slate-400">
            UI Concept minh họa bố cục phân tích — chưa kết nối công thức OEE/năng suất nghiệp vụ từ Production API.
          </span>
        </div>
      )}
    </div>
  );
};

