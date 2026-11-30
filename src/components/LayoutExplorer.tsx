import React, { useMemo, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FolderTree,
  Layers,
  User,
} from 'lucide-react';
import {
  ProductionLine,
  ProductionUnit,
  Seat,
  Site,
  Workcenter,
} from '../types/mes';
import { getSeatStatusVisual } from '../utils/vietnameseSearch';

interface LayoutExplorerProps {
  siteLabel: string;
  physicalScopeLabel?: string;
  units: ProductionUnit[];
  lines: ProductionLine[];
  workcenters: Workcenter[];
  seats: Seat[];
  selectedLineId: string | null;
  selectedWcId: string | null;
  selectedSeatId: string | null;
  isEmptyScenario: boolean;
  onFocusLine: (line: ProductionLine) => void;
  onFocusWorkcenter: (wc: Workcenter) => void;
  onFocusSeat: (seat: Seat) => void;
}

export const LayoutExplorer: React.FC<LayoutExplorerProps> = ({
  siteLabel,
  physicalScopeLabel,
  units,
  lines,
  workcenters,
  seats,
  selectedLineId,
  selectedWcId,
  selectedSeatId,
  isEmptyScenario,
  onFocusLine,
  onFocusWorkcenter,
  onFocusSeat,
}) => {
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  const toggleNode = (id: string, defaultOpen = false) => {
    setExpandedNodes((prev) => {
      const current = prev[id] ?? defaultOpen;
      return { ...prev, [id]: !current };
    });
  };

  // Pre-index hierarchy in O(N) instead of O(N^2) filters
  const { linesByUnitId, wcsByLineId, standaloneWcsByUnitId, seatsByWcId } = useMemo(() => {
    const lByU = new Map<string, ProductionLine[]>();
    for (const l of lines) {
      const arr = lByU.get(l.unitId);
      if (arr) arr.push(l);
      else lByU.set(l.unitId, [l]);
    }

    const wByL = new Map<string, Workcenter[]>();
    const swByU = new Map<string, Workcenter[]>();
    for (const w of workcenters) {
      if (w.parentType === 'LINE') {
        const arr = wByL.get(w.parentId);
        if (arr) arr.push(w);
        else wByL.set(w.parentId, [w]);
      } else {
        const arr = swByU.get(w.unitId);
        if (arr) arr.push(w);
        else swByU.set(w.unitId, [w]);
      }
    }

    const sByW = new Map<string, Seat[]>();
    for (const s of seats) {
      const arr = sByW.get(s.wcId);
      if (arr) arr.push(s);
      else sByW.set(s.wcId, [s]);
    }

    return {
      linesByUnitId: lByU,
      wcsByLineId: wByL,
      standaloneWcsByUnitId: swByU,
      seatsByWcId: sByW,
    };
  }, [lines, workcenters, seats]);

  const renderWcNode = (wc: Workcenter) => {
    const wcSeats = seatsByWcId.get(wc.id) ?? [];
    const isExpanded = expandedNodes[wc.id] ?? false;
    const isSelected = selectedWcId === wc.id && !selectedSeatId;

    return (
      <div key={wc.id} className="select-none">
        <div
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
            isSelected
              ? 'bg-blue-50 text-blue-800 font-medium'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
          onClick={() => onFocusWorkcenter(wc)}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleNode(wc.id, false);
            }}
            aria-label={isExpanded ? `Thu gọn ${wc.name}` : `Mở rộng ${wc.name}`}
            className="p-0.5 text-slate-400 hover:text-slate-700 shrink-0"
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>
          {wc.executionMode === 'HUMAN_MACHINE' ? (
            <Cpu className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          ) : (
            <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          )}
          <span className="truncate flex-1">{wc.name}</span>
          <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
            {wcSeats.length}
          </span>
        </div>

        {isExpanded && (
          <div className="ml-5 pl-2 border-l border-slate-200 space-y-0.5 my-0.5">
            {wcSeats.map((seat) => {
              const { visual } = getSeatStatusVisual(seat.bags);
              const isSeatActive = selectedSeatId === seat.id;
              return (
                <button
                  key={seat.id}
                  type="button"
                  onClick={() => onFocusSeat(seat)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded text-left text-[11px] transition-colors ${
                    isSeatActive
                      ? 'bg-blue-600 text-white font-medium'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: isSeatActive ? '#FFFFFF' : visual.dotColor,
                      }}
                    />
                    <span className="font-mono-tabular truncate">{seat.code}</span>
                  </span>
                  <span
                    className={`font-mono-tabular text-[10px] shrink-0 ${
                      isSeatActive ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {seat.bags.length > 0 ? `${seat.bags.length} Bag` : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className="w-68 bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-hidden"
      aria-label="Layout Explorer"
    >
      <div className="px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FolderTree className="w-4 h-4 text-slate-500" />
          <h2 className="text-xs font-display font-semibold text-slate-900">
            Layout Explorer
          </h2>
        </div>
        <span className="text-[11px] font-mono-tabular text-slate-500">
          {isEmptyScenario ? 0 : seats.length} Seat
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 mes-scroll">
        {isEmptyScenario || units.length === 0 ? (
          <div className="py-8 px-3 text-center text-xs text-slate-500">
            Chưa có cấu trúc Layout trong phạm vi đã chọn.
          </div>
        ) : (
          <>
            <div className="px-2 py-1.5 rounded bg-slate-50 border border-slate-200/80">
              <div className="text-[11px] text-slate-500 truncate">{siteLabel}</div>
              {physicalScopeLabel && (
                <div className="text-[11px] font-medium text-blue-700 truncate mt-0.5">
                  {physicalScopeLabel}
                </div>
              )}
              <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                {units.length === 1
                  ? `${units[0].code} · ${units[0].name}`
                  : `${units.length} Phân xưởng · ${lines.length} Line · ${workcenters.length} WC`}
              </div>
            </div>

            {units.map((unit, uIdx) => {
              const unitLines = linesByUnitId.get(unit.id) ?? [];
              const standaloneWcs = standaloneWcsByUnitId.get(unit.id) ?? [];
              const unitDefaultExpanded = units.length === 1 || uIdx === 0;
              const isUnitExpanded = expandedNodes[`unit:${unit.id}`] ?? unitDefaultExpanded;

              let unitSeatTotal = 0;
              for (const l of unitLines) {
                for (const w of wcsByLineId.get(l.id) ?? []) {
                  unitSeatTotal += (seatsByWcId.get(w.id) ?? []).length;
                }
              }
              for (const w of standaloneWcs) {
                unitSeatTotal += (seatsByWcId.get(w.id) ?? []).length;
              }

              return (
                <div key={unit.id} className="space-y-1">
                  {units.length > 1 && (
                    <button
                      type="button"
                      onClick={() => toggleNode(`unit:${unit.id}`, unitDefaultExpanded)}
                      className="w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded bg-slate-50/80 hover:bg-slate-100 text-xs font-semibold text-slate-800"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        {isUnitExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{unit.name}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                        {unitSeatTotal}
                      </span>
                    </button>
                  )}

                  {isUnitExpanded && (
                    <div className={units.length > 1 ? 'pl-2 space-y-1' : 'space-y-1'}>
                      {unitLines.map((line, lIdx) => {
                        const lineWcs = wcsByLineId.get(line.id) ?? [];
                        const lineSeatCount = lineWcs.reduce(
                          (sum, wc) => sum + (seatsByWcId.get(wc.id) ?? []).length,
                          0
                        );
                        const defaultLineOpen = units.length === 1 && lIdx === 0;
                        const isExpanded = expandedNodes[line.id] ?? defaultLineOpen;
                        const isLineSelected =
                          selectedLineId === line.id && !selectedWcId && !selectedSeatId;

                        return (
                          <div key={line.id}>
                            <div
                              onClick={() => onFocusLine(line)}
                              className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                                isLineSelected
                                  ? 'bg-blue-50 text-blue-800 font-medium'
                                  : line.configStatus === 'INACTIVE'
                                  ? 'text-slate-400 hover:bg-slate-100'
                                  : 'text-slate-800 hover:bg-slate-100 font-medium'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleNode(line.id, defaultLineOpen);
                                }}
                                aria-label={isExpanded ? `Thu gọn ${line.name}` : `Mở rộng ${line.name}`}
                                className="p-0.5 text-slate-400 hover:text-slate-700 shrink-0"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <Layers className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                              <span className="truncate flex-1">{line.name}</span>
                              <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
                                {lineSeatCount}
                              </span>
                            </div>

                            {isExpanded && (
                              <div className="ml-4 pl-2 border-l border-slate-200 space-y-0.5 mt-0.5">
                                {lineWcs.map(renderWcNode)}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {standaloneWcs.length > 0 && (
                        <div className="pt-1.5 mt-1.5 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => toggleNode(`standalone:${unit.id}`, units.length === 1)}
                            className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                          >
                            <span className="flex items-center gap-1">
                              {(expandedNodes[`standalone:${unit.id}`] ?? units.length === 1) ? (
                                <ChevronDown className="w-3 h-3" />
                              ) : (
                                <ChevronRight className="w-3 h-3" />
                              )}
                              <span>Trực thuộc Unit (Ngoài Line)</span>
                            </span>
                            <span className="font-mono-tabular">{standaloneWcs.length} WC</span>
                          </button>
                          {(expandedNodes[`standalone:${unit.id}`] ?? units.length === 1) && (
                            <div className="mt-1 space-y-0.5 pl-1">
                              {standaloneWcs.map(renderWcNode)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </aside>
  );
};
