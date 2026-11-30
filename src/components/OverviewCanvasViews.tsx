import React from 'react';
import { ArrowRight, Building2, Layers } from 'lucide-react';
import {
  BagTransferEvent,
  Building,
  Floor,
  FloorLayout,
  ProductionUnit,
  Seat,
  Site,
  Workcenter,
} from '../types/mes';
import { getSeatStatusVisual } from '../utils/vietnameseSearch';

interface OverviewCanvasViewsProps {
  mode: 'SITE_OVERVIEW' | 'BUILDING_OVERVIEW';
  sites: Site[];
  buildings: Building[];
  floors: Floor[];
  floorLayouts: Record<string, FloorLayout>;
  units: ProductionUnit[];
  workcenters: Workcenter[];
  seats: Seat[];
  selectedBuildingId: string;
  activeTransfer: BagTransferEvent | null;
  onSelectBuilding: (buildingId: string) => void;
  onSelectFloor: (floorId: string, buildingId: string) => void;
}

export const OverviewCanvasViews: React.FC<OverviewCanvasViewsProps> = ({
  mode,
  sites,
  buildings,
  floors,
  floorLayouts,
  units,
  workcenters,
  seats,
  selectedBuildingId,
  activeTransfer,
  onSelectBuilding,
  onSelectFloor,
}) => {
  const siteMap = new Map(sites.map((s) => [s.id, s]));
  const unitMap = new Map(units.map((u) => [u.id, u]));

  const computeFloorStats = (floorId: string) => {
    const fSeats = seats.filter((s) => s.floorId === floorId);
    const fWcs = workcenters.filter((w) => w.floorId === floorId);
    let bagCount = 0;
    let onCount = 0;
    let setupCount = 0;
    let inCount = 0;
    let offCount = 0;
    for (const s of fSeats) {
      bagCount += s.bags.length;
      const { primaryBag } = getSeatStatusVisual(s.bags);
      if (primaryBag?.status === 'ON') onCount++;
      else if (primaryBag?.status === 'SETUP') setupCount++;
      else if (primaryBag?.status === 'IN') inCount++;
      else if (primaryBag?.status === 'OFF') offCount++;
    }
    return {
      seatCount: fSeats.length,
      wcCount: fWcs.length,
      bagCount,
      onCount,
      setupCount,
      inCount,
      offCount,
    };
  };

  if (mode === 'SITE_OVERVIEW') {
    return (
      <div className="flex-1 overflow-auto p-6 mes-scroll factory-grid-bg">
        <div className="max-w-6xl mx-auto space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Tổng quan Tòa nhà & Tầng (Site Overview)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cấu trúc vật lý Site → Building → Floor độc lập với cấu trúc vận hành Unit → Line/WC → Seat.
              </p>
            </div>
            <div className="text-xs font-mono-tabular text-slate-600">
              {buildings.length} Tòa nhà · {floors.length} Tầng · {seats.length} Seat
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {buildings.map((bld) => {
              const site = siteMap.get(bld.siteId);
              const bFloors = floors
                .filter((f) => f.buildingId === bld.id)
                .sort((a, b) => b.levelIndex - a.levelIndex);
              const bSeats = seats.filter((s) => s.buildingId === bld.id);
              const bBags = bSeats.reduce((sum, s) => sum + s.bags.length, 0);
              const bActive = bSeats.filter((s) =>
                s.bags.some((b) => b.status === 'ON' || b.status === 'SETUP')
              ).length;

              return (
                <section
                  key={bld.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 shadow-2xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500 truncate">
                          {site?.name ?? bld.siteId} · {bld.code}
                        </div>
                        <h3 className="text-sm font-display font-semibold text-slate-900 mt-0.5">
                          {bld.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectBuilding(bld.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>Tổng quan Tòa nhà</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular text-slate-600 pb-3 border-b border-slate-100">
                      <span>{bFloors.length} Tầng</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <strong className="text-slate-900">{bActive}</strong>/{bSeats.length} Seat chạy
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <strong className="text-slate-900">{bBags}</strong> Bag mẹ
                      </span>
                    </div>

                    {/* Stacked Floor Schematic (Top to Ground) */}
                    <div className="space-y-2">
                      {bFloors.map((fl) => {
                        const stats = computeFloorStats(fl.id);
                        const floorUnitNames = fl.unitIds
                          .map((uid) => unitMap.get(uid)?.name ?? uid)
                          .join(', ');
                        const isTransferTouch =
                          activeTransfer?.isCrossFloor &&
                          (activeTransfer.fromFloorId === fl.id ||
                            activeTransfer.toFloorId === fl.id);

                        return (
                          <button
                            key={fl.id}
                            type="button"
                            onClick={() => onSelectFloor(fl.id, bld.id)}
                            className={`w-full text-left px-3 py-2.5 rounded border transition-colors flex items-center justify-between gap-3 ${
                              isTransferTouch
                                ? 'border-amber-400 bg-amber-50/60'
                                : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-mono-tabular font-bold text-slate-900">
                                  {fl.shortLabel}
                                </span>
                                <span className="font-medium text-slate-800 truncate">
                                  {fl.name.replace(/^Tầng \d+\s*·\s*/, '')}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {floorUnitNames}
                              </div>
                            </div>

                            <div className="text-right font-mono-tabular text-[11px] shrink-0">
                              <div className="text-slate-900 font-semibold">
                                {stats.bagCount} Bag
                              </div>
                              <div className="text-slate-500">
                                {stats.onCount + stats.setupCount}/{stats.seatCount} chạy
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // BUILDING_OVERVIEW
  const building = buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0];
  const bFloors = floors
    .filter((f) => f.buildingId === building?.id)
    .sort((a, b) => b.levelIndex - a.levelIndex);

  return (
    <div className="flex-1 overflow-auto p-6 mes-scroll factory-grid-bg">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Building2 className="w-3.5 h-3.5" />
              <span>{building?.code}</span>
              <span aria-hidden="true">·</span>
              <span>{bFloors.length} Tầng</span>
            </div>
            <h2 className="text-base font-display font-semibold text-slate-900 mt-0.5">
              {building?.name ?? 'Tổng quan Tòa nhà'}
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Chọn bất kỳ tầng nào bên dưới để mở mặt bằng 2D chi tiết của tầng đó.
          </p>
        </div>

        <div className="space-y-3">
          {bFloors.map((fl) => {
            const stats = computeFloorStats(fl.id);
            const layout = floorLayouts[fl.id];
            const zones = layout?.zones ?? [];
            const isSource =
              activeTransfer?.isCrossFloor && activeTransfer.fromFloorId === fl.id;
            const isDest =
              activeTransfer?.isCrossFloor && activeTransfer.toFloorId === fl.id;

            return (
              <div
                key={fl.id}
                onClick={() => building && onSelectFloor(fl.id, building.id)}
                className={`bg-white border rounded-lg p-4 cursor-pointer transition-colors ${
                  isDest
                    ? 'border-emerald-500 bg-emerald-50/30'
                    : isSource
                    ? 'border-amber-400 bg-amber-50/30'
                    : 'border-slate-200 hover:border-blue-500'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 text-sm">
                      <span className="font-mono-tabular font-bold text-blue-700">
                        {fl.shortLabel}
                      </span>
                      <span className="font-display font-semibold text-slate-900 truncate">
                        {fl.name}
                      </span>
                      {isSource && (
                        <span className="text-[11px] font-medium text-amber-700">
                          · Đang xuất {activeTransfer?.bagCode}
                        </span>
                      )}
                      {isDest && (
                        <span className="text-[11px] font-medium text-emerald-700">
                          · Đang nhận {activeTransfer?.bagCode}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{fl.description}</p>
                  </div>

                  <div className="flex items-center gap-5 text-xs font-mono-tabular shrink-0">
                    <div>
                      <div className="text-[10px] text-slate-400">Kích thước</div>
                      <div className="text-slate-700">
                        {fl.canvasWidth} × {fl.canvasHeight}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Workcenter</div>
                      <div className="text-slate-900 font-semibold">{stats.wcCount} WC</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Seat chạy</div>
                      <div className="text-slate-900 font-semibold">
                        {stats.onCount + stats.setupCount}/{stats.seatCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Bag hiện có</div>
                      <div className="text-blue-700 font-bold">{stats.bagCount}</div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (building) onSelectFloor(fl.id, building.id);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white text-xs font-sans font-medium whitespace-nowrap"
                    >
                      <span>Mở tầng</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Physical Zones & Unit distribution inside this Floor */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                    <span className="flex items-center gap-1 text-slate-400">
                      <Layers className="w-3.5 h-3.5" />
                      Phân khu:
                    </span>
                    {zones.map((z) => (
                      <span key={z.id} className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: z.color }}
                        />
                        <span className="font-medium text-slate-800">{z.name}</span>
                        <span className="font-mono-tabular text-slate-400">
                          ({z.wcIds.length} WC)
                        </span>
                      </span>
                    ))}
                  </div>

                  {/* Mini status proportion bar */}
                  <div className="w-44 h-2 bg-slate-100 rounded-xs overflow-hidden flex shrink-0">
                    {stats.seatCount > 0 && (
                      <>
                        <div
                          style={{ width: `${(stats.onCount / stats.seatCount) * 100}%` }}
                          className="bg-green-600 h-full"
                        />
                        <div
                          style={{ width: `${(stats.setupCount / stats.seatCount) * 100}%` }}
                          className="bg-blue-600 h-full"
                        />
                        <div
                          style={{ width: `${(stats.inCount / stats.seatCount) * 100}%` }}
                          className="bg-yellow-500 h-full"
                        />
                        <div
                          style={{ width: `${(stats.offCount / stats.seatCount) * 100}%` }}
                          className="bg-orange-600 h-full"
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
