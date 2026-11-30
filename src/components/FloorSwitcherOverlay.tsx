import React from 'react';
import { Building2, Layers } from 'lucide-react';
import { BagTransferEvent, Building, Floor, PhysicalViewMode } from '../types/mes';

interface FloorSwitcherOverlayProps {
  building: Building | undefined;
  floors: Floor[];
  activeFloorId: string | null;
  physicalViewMode: PhysicalViewMode;
  bagCountByFloor: Record<string, number>;
  seatCountByFloor: Record<string, number>;
  activeTransfer: BagTransferEvent | null;
  onSelectFloor: (floorId: string) => void;
  onSelectBuildingOverview: () => void;
}

/**
 * Vertical floating Floor Switcher on Canvas.
 * Automatically hidden when the active Building has <= 1 floor.
 */
export const FloorSwitcherOverlay: React.FC<FloorSwitcherOverlayProps> = ({
  building,
  floors,
  activeFloorId,
  physicalViewMode,
  bagCountByFloor,
  seatCountByFloor,
  activeTransfer,
  onSelectFloor,
  onSelectBuildingOverview,
}) => {
  // Rule: Auto-hide Floor Switcher if only 1 floor exists
  if (floors.length <= 1) {
    return null;
  }

  // Stack highest floor at the top (elevator floor panel convention)
  const orderedFloors = [...floors].sort((a, b) => b.levelIndex - a.levelIndex);

  return (
    <nav
      aria-label="Chọn tầng nhà máy"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute left-3 top-14 z-20 flex flex-col bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md shadow-sm overflow-hidden w-40 select-none"
    >
      {/* Building Overview Switch */}
      <button
        type="button"
        onClick={onSelectBuildingOverview}
        title="Xem tổng quan tất cả các tầng trong Tòa nhà"
        className={`px-2.5 py-1.5 border-b border-slate-200 flex items-center justify-between gap-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
          physicalViewMode === 'BUILDING_OVERVIEW'
            ? 'bg-slate-900 text-white'
            : 'bg-slate-50/90 text-slate-700 hover:bg-slate-100'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{building?.code ?? 'Tòa nhà'}</span>
        </span>
        <Layers className="w-3 h-3 opacity-70 shrink-0" />
      </button>

      {/* Vertical Floor Stack */}
      <div className="divide-y divide-slate-100">
        {orderedFloors.map((floor) => {
          const isActive =
            physicalViewMode === 'FLOOR_LAYOUT' && activeFloorId === floor.id;
          const bags = bagCountByFloor[floor.id] ?? 0;
          const seats = seatCountByFloor[floor.id] ?? 0;

          const isTransferSource =
            activeTransfer?.isCrossFloor && activeTransfer.fromFloorId === floor.id;
          const isTransferDest =
            activeTransfer?.isCrossFloor && activeTransfer.toFloorId === floor.id;

          return (
            <button
              key={floor.id}
              type="button"
              onClick={() => onSelectFloor(floor.id)}
              title={`${floor.name} · ${seats} Seat · ${bags} Bag`}
              className={`w-full px-2.5 py-2 text-left transition-colors relative flex items-center justify-between gap-2 ${
                isActive
                  ? 'bg-blue-50 text-blue-900 font-semibold'
                  : isTransferDest
                  ? 'bg-amber-50/80 text-amber-950'
                  : isTransferSource
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs">
                  <span
                    className={`font-mono-tabular font-bold shrink-0 ${
                      isActive ? 'text-blue-700' : 'text-slate-900'
                    }`}
                  >
                    {floor.shortLabel}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-[11px] truncate">
                    {floor.name.replace(/^Tầng \d+\s*·\s*/, '')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular text-slate-500 mt-0.5">
                  <span>{seats} Seat</span>
                  <span aria-hidden="true">·</span>
                  <span className={isActive ? 'text-blue-700 font-medium' : 'text-slate-600'}>
                    {bags} Bag
                  </span>
                  {isTransferSource && (
                    <span className="text-amber-700 font-semibold">· Xuất</span>
                  )}
                  {isTransferDest && (
                    <span className="text-emerald-700 font-semibold">· Nhận +1</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
