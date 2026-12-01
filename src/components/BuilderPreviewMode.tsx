import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Code2,
  Copy,
  Info,
  Layers,
  Lock,
  MapPin,
  Monitor,
  Plus,
} from 'lucide-react';
import {
  Building,
  Floor,
  FloorLayout,
  PhysicalZone,
  ProductionLine,
  ProductionUnit,
  Seat,
  Workcenter,
} from '../types/mes';

interface BuilderPreviewModeProps {
  buildings: Building[];
  floors: Floor[];
  floorLayouts: Record<string, FloorLayout>;
  units: ProductionUnit[];
  lines: ProductionLine[];
  workcenters: Workcenter[];
  seats: Seat[];
  selectedBuildingId: string;
  selectedFloorId: string;
  onSwitchToMonitor: () => void;
}

export const BuilderPreviewMode: React.FC<BuilderPreviewModeProps> = ({
  buildings,
  floors: initialFloors,
  floorLayouts: initialFloorLayouts,
  units,
  lines,
  workcenters,
  seats,
  selectedBuildingId: initialBuildingId,
  selectedFloorId: initialFloorId,
  onSwitchToMonitor,
}) => {
  // Independent local Builder draft state (strictly isolated from Monitor runtime state)
  const [draftFloors, setDraftFloors] = useState<Floor[]>(initialFloors);
  const [draftLayouts, setDraftLayouts] =
    useState<Record<string, FloorLayout>>(initialFloorLayouts);

  const [builderBuildingId, setBuilderBuildingId] = useState<string>(
    initialBuildingId || buildings[0]?.id || ''
  );
  const [builderFloorId, setBuilderFloorId] = useState<string>(
    initialFloorId || initialFloors[0]?.id || ''
  );

  // Local physical mapping overrides: wcId -> { floorId, zoneId }
  const [wcLocationOverrides, setWcLocationOverrides] = useState<
    Record<string, { floorId: string; zoneId?: string }>
  >({});

  const [showRawJson, setShowRawJson] = useState(false);
  const [showAddFloorForm, setShowAddFloorForm] = useState(false);
  const [newFloorShort, setNewFloorShort] = useState('');
  const [newFloorName, setNewFloorName] = useState('');
  const [newFloorW, setNewFloorW] = useState(1800);
  const [newFloorH, setNewFloorH] = useState(900);
  const [builderNotice, setBuilderNotice] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<'FLOORS' | 'MAPPING'>('FLOORS');

  const activeBuilding = useMemo(
    () => buildings.find((b) => b.id === builderBuildingId) ?? buildings[0],
    [buildings, builderBuildingId]
  );

  const buildingFloors = useMemo(
    () =>
      draftFloors
        .filter((f) => f.buildingId === activeBuilding?.id)
        .sort((a, b) => b.levelIndex - a.levelIndex),
    [draftFloors, activeBuilding?.id]
  );

  const activeFloor = useMemo(
    () =>
      buildingFloors.find((f) => f.id === builderFloorId) ?? buildingFloors[0],
    [buildingFloors, builderFloorId]
  );

  const activeLayout = activeFloor ? draftLayouts[activeFloor.id] : undefined;

  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const lineMap = useMemo(() => new Map(lines.map((l) => [l.id, l])), [lines]);
  const floorMap = useMemo(
    () => new Map(draftFloors.map((f) => [f.id, f])),
    [draftFloors]
  );

  // Effective physical mapping of workcenters (combining initial + draft overrides)
  const getEffectiveWcFloorId = (wc: Workcenter) =>
    wcLocationOverrides[wc.id]?.floorId ?? wc.floorId ?? '';

  const floorLines = useMemo(
    () =>
      activeFloor
        ? lines.filter((l) => l.floorId === activeFloor.id && !activeFloor.isClonedTemplate)
        : [],
    [lines, activeFloor]
  );

  const floorWorkcenters = useMemo(
    () =>
      activeFloor
        ? workcenters.filter((w) => getEffectiveWcFloorId(w) === activeFloor.id)
        : [],
    [workcenters, activeFloor, wcLocationOverrides]
  );

  const siteBuildingWorkcenters = useMemo(() => {
    const bSite = activeBuilding?.siteId;
    return bSite ? workcenters.filter((w) => w.siteId === bSite) : workcenters;
  }, [workcenters, activeBuilding?.siteId]);

  const handleSelectBuilding = (bId: string) => {
    setBuilderBuildingId(bId);
    const firstFloor = draftFloors.find((f) => f.buildingId === bId);
    if (firstFloor) setBuilderFloorId(firstFloor.id);
    setBuilderNotice(null);
  };

  const handleCreateFloor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBuilding) return;
    const nextLevel =
      buildingFloors.reduce((mx, f) => Math.max(mx, f.levelIndex), 0) + 1;
    const shortLabel = newFloorShort.trim() || `T${nextLevel}`;
    const name = newFloorName.trim() || `Tầng ${nextLevel} · Mặt bằng mới`;
    const newId = `draft-floor-${Date.now()}`;
    const safeW = Math.max(800, Math.min(4000, Number(newFloorW) || 1800));
    const safeH = Math.max(500, Math.min(2500, Number(newFloorH) || 900));

    const newFloor: Floor = {
      id: newId,
      code: `${activeBuilding.code}_${shortLabel.toUpperCase()}`,
      shortLabel,
      name,
      levelIndex: nextLevel,
      buildingId: activeBuilding.id,
      siteId: activeBuilding.siteId,
      canvasWidth: safeW,
      canvasHeight: safeH,
      configStatus: 'DRAFT',
      description: 'Tầng cấu hình mới trong Builder Mode (chưa gán Workcenter).',
      unitIds: [],
    };

    const newLayout: FloorLayout = {
      floorId: newId,
      canvasWidth: safeW,
      canvasHeight: safeH,
      zones: [
        {
          id: `zone-${newId}-1`,
          code: `ZONE_${shortLabel}_A`,
          name: 'Khu vực Vật lý A (Draft)',
          floorId: newId,
          buildingId: activeBuilding.id,
          siteId: activeBuilding.siteId,
          color: '#2563EB',
          x: 96,
          y: 84,
          w: safeW - 144,
          h: safeH - 130,
          lineIds: [],
          wcIds: [],
        },
      ],
      elements: [
        {
          id: `${newId}-wall-n`,
          type: 'WALL',
          x: 16,
          y: 66,
          w: safeW - 32,
          h: 6,
        },
        {
          id: `${newId}-wall-s`,
          type: 'WALL',
          x: 16,
          y: safeH - 22,
          w: safeW - 32,
          h: 6,
        },
        {
          id: `${newId}-lift`,
          type: 'ROOM',
          x: 18,
          y: 88,
          w: 64,
          h: 150,
          label: `Thang ${shortLabel}`,
        },
        {
          id: `${newId}-door`,
          type: 'DOOR',
          x: 200,
          y: safeH - 26,
          w: 110,
          h: 12,
          label: 'Cửa',
        },
      ],
      benches: [],
      lineFrames: {},
      wcFrames: {},
    };

    setDraftFloors((prev) => [...prev, newFloor]);
    setDraftLayouts((prev) => ({ ...prev, [newId]: newLayout }));
    setBuilderFloorId(newId);
    setShowAddFloorForm(false);
    setNewFloorShort('');
    setNewFloorName('');
    setBuilderNotice(
      `Đã tạo nháp ${shortLabel} · ${name} (${safeW}×${safeH}). Dữ liệu Monitor không bị ảnh hưởng.`
    );
  };

  /**
   * Duplicate Layout: Copies ONLY physical architecture, benches, and zone frames.
   * Strictly 0 runtime workers, machines, seats, or bags are copied.
   */
  const handleDuplicateActiveFloor = () => {
    if (!activeFloor || !activeLayout || !activeBuilding) return;
    const nextLevel =
      buildingFloors.reduce((mx, f) => Math.max(mx, f.levelIndex), 0) + 1;
    const newId = `clone-floor-${Date.now()}`;
    const shortLabel = `T${nextLevel}`;

    const clonedFloor: Floor = {
      id: newId,
      code: `${activeFloor.code}_COPY_${nextLevel}`,
      shortLabel,
      name: `${activeFloor.name} (Bản sao Layout)`,
      levelIndex: nextLevel,
      buildingId: activeBuilding.id,
      siteId: activeBuilding.siteId,
      canvasWidth: activeFloor.canvasWidth,
      canvasHeight: activeFloor.canvasHeight,
      configStatus: 'DRAFT',
      description: `Nhân bản mặt bằng vật lý từ ${activeFloor.shortLabel} (0 nguồn lực/Bag runtime).`,
      unitIds: [],
      isClonedTemplate: true,
    };

    const clonedZones: PhysicalZone[] = activeLayout.zones.map((z, idx) => ({
      ...z,
      id: `zone-${newId}-${idx + 1}`,
      floorId: newId,
      unitId: undefined,
      lineIds: [],
      wcIds: [],
    }));

    const clonedLayout: FloorLayout = {
      floorId: newId,
      canvasWidth: activeLayout.canvasWidth,
      canvasHeight: activeLayout.canvasHeight,
      zones: clonedZones,
      elements: activeLayout.elements.map((el, idx) => ({
        ...el,
        id: `${newId}-el-${idx}`,
      })),
      benches: activeLayout.benches.map((b, idx) => ({
        ...b,
        id: `${newId}-bench-${idx}`,
        wcId: `template-wc-${idx}`,
      })),
      lineFrames: {},
      wcFrames: {},
    };

    setDraftFloors((prev) => [...prev, clonedFloor]);
    setDraftLayouts((prev) => ({ ...prev, [newId]: clonedLayout }));
    setBuilderFloorId(newId);
    setBuilderNotice(
      `Đã nhân bản bố trí vật lý từ ${activeFloor.shortLabel} sang ${shortLabel} (${clonedLayout.benches.length} dãy bàn, ${clonedLayout.elements.length} cấu kiện — 0 công nhân, 0 máy, 0 Bag runtime).`
    );
  };

  const handleAssignWcFloor = (wc: Workcenter, targetFloorId: string) => {
    const targetZones = draftLayouts[targetFloorId]?.zones ?? [];
    setWcLocationOverrides((prev) => ({
      ...prev,
      [wc.id]: {
        floorId: targetFloorId,
        zoneId: targetZones[0]?.id,
      },
    }));
    const targetFloor = floorMap.get(targetFloorId);
    setBuilderNotice(
      `Đã cập nhật nháp vị trí vật lý cho ${wc.code} → ${targetFloor?.shortLabel ?? targetFloorId} (giữ nguyên cây nghiệp vụ ${unitMap.get(wc.unitId)?.code ?? wc.unitId}).`
    );
  };

  const layoutPayload = activeFloor
    ? {
        building: activeBuilding
          ? { id: activeBuilding.id, code: activeBuilding.code, name: activeBuilding.name }
          : null,
        floor: {
          id: activeFloor.id,
          code: activeFloor.code,
          shortLabel: activeFloor.shortLabel,
          levelIndex: activeFloor.levelIndex,
          configStatus: activeFloor.configStatus,
          isClonedTemplate: Boolean(activeFloor.isClonedTemplate),
          w: activeFloor.canvasWidth,
          h: activeFloor.canvasHeight,
        },
        zones: (activeLayout?.zones ?? []).map((z) => ({
          id: z.id,
          code: z.code,
          x: z.x,
          y: z.y,
          w: z.w,
          h: z.h,
          unitId: z.unitId ?? null,
        })),
        physicalBenchesCount: activeLayout?.benches.length ?? 0,
        physicalElementsCount: activeLayout?.elements.length ?? 0,
        mappedWorkcenters: floorWorkcenters.map((w) => ({
          id: w.id,
          code: w.code,
          businessUnitId: w.unitId,
          parentType: w.parentType,
          parentId: w.parentId,
          frame: activeLayout?.wcFrames[w.id] ?? { x: w.x, y: w.y, w: w.w, h: w.h },
        })),
      }
    : null;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50">
      {/* Builder Concept Banner & Actions */}
      <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 text-xs text-blue-950 min-w-0">
          <Lock className="w-4 h-4 text-blue-700 shrink-0" />
          <span className="font-semibold whitespace-nowrap">
            Chế độ Chỉnh sửa (Builder Concept · Multi-floor):
          </span>
          <span className="text-blue-800 truncate">
            Cấu hình Tòa nhà / Tầng, Nhân bản bố trí (không sao chép nguồn lực/Bag) và Mapping vị trí vật lý tách biệt với Monitor.
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={activeBuilding?.id ?? ''}
            onChange={(e) => handleSelectBuilding(e.target.value)}
            aria-label="Chọn Tòa nhà trong Builder"
            className="h-7 px-2 rounded bg-white border border-blue-200 text-xs font-medium text-slate-800"
          >
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} · {b.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDuplicateActiveFloor}
            disabled={!activeFloor || !activeLayout}
            className="flex items-center gap-1.5 h-7 px-2.5 rounded bg-white border border-blue-200 text-xs font-medium text-blue-800 hover:bg-blue-100/60 disabled:opacity-45 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Nhân bản bố trí</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            className="flex items-center gap-1.5 h-7 px-2.5 rounded bg-white border border-blue-200 text-xs font-medium text-blue-800 hover:bg-blue-100/60 whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{showRawJson ? 'Xem Blueprint' : 'Xem Floor JSON'}</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToMonitor}
            className="flex items-center gap-1.5 h-7 px-3 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Về Giám sát</span>
          </button>
        </div>
      </div>

      {builderNotice && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-1.5 flex items-center justify-between gap-2 text-xs text-emerald-900 shrink-0">
          <span className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>{builderNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setBuilderNotice(null)}
            className="text-[11px] font-medium text-emerald-800 hover:underline shrink-0"
          >
            Ẩn
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar: Floor Stack & Physical Mapping */}
        <aside className="w-80 bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-hidden">
          <div className="p-2 border-b border-slate-200 flex items-center gap-1 bg-slate-50/70">
            <button
              type="button"
              onClick={() => setSidebarTab('FLOORS')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-medium transition-colors ${
                sidebarTab === 'FLOORS'
                  ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Tầng ({buildingFloors.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('MAPPING')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-medium transition-colors ${
                sidebarTab === 'MAPPING'
                  ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Mapping vị trí</span>
            </button>
          </div>

          {sidebarTab === 'FLOORS' ? (
            <div className="flex-1 overflow-y-auto p-3 space-y-3 mes-scroll text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Building2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>{activeBuilding?.code}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddFloorForm((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium"
                >
                  <Plus className="w-3 h-3" />
                  <span>Thêm Tầng</span>
                </button>
              </div>

              {showAddFloorForm && (
                <form
                  onSubmit={handleCreateFloor}
                  className="p-2.5 rounded-md border border-blue-200 bg-blue-50/50 space-y-2"
                >
                  <div className="text-[11px] font-semibold text-blue-900">
                    Tạo cấu hình Tầng mới (Draft)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={newFloorShort}
                      onChange={(e) => setNewFloorShort(e.target.value)}
                      placeholder={`T${buildingFloors.length + 1}`}
                      className="h-7 px-2 rounded border border-slate-300 bg-white text-xs font-mono-tabular"
                    />
                    <input
                      type="text"
                      value={newFloorName}
                      onChange={(e) => setNewFloorName(e.target.value)}
                      placeholder="Tên tầng..."
                      className="col-span-2 h-7 px-2 rounded border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="text-[10px] text-slate-600">
                      Rộng (px)
                      <input
                        type="number"
                        value={newFloorW}
                        onChange={(e) => setNewFloorW(Number(e.target.value))}
                        className="mt-0.5 w-full h-7 px-2 rounded border border-slate-300 bg-white text-xs font-mono-tabular"
                      />
                    </label>
                    <label className="text-[10px] text-slate-600">
                      Cao (px)
                      <input
                        type="number"
                        value={newFloorH}
                        onChange={(e) => setNewFloorH(Number(e.target.value))}
                        className="mt-0.5 w-full h-7 px-2 rounded border border-slate-300 bg-white text-xs font-mono-tabular"
                      />
                    </label>
                  </div>
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddFloorForm(false)}
                      className="px-2 py-1 rounded text-[11px] text-slate-600 hover:bg-slate-200/60"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-medium"
                    >
                      Lưu nháp Tầng
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1.5">
                {buildingFloors.map((fl) => {
                  const isActive = fl.id === activeFloor?.id;
                  const layout = draftLayouts[fl.id];
                  const mappedWcs = workcenters.filter(
                    (w) => getEffectiveWcFloorId(w) === fl.id
                  );
                  return (
                    <button
                      key={fl.id}
                      type="button"
                      onClick={() => setBuilderFloorId(fl.id)}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors ${
                        isActive
                          ? 'bg-blue-50/70 border-blue-400'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular font-bold text-slate-900">
                          {fl.shortLabel} · {fl.code}
                        </span>
                        <span className="font-mono-tabular text-[10px] text-slate-500">
                          {fl.configStatus}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-700 truncate mt-0.5">
                        {fl.name}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px] font-mono-tabular text-slate-500">
                        <span>
                          {fl.canvasWidth}×{fl.canvasHeight}
                        </span>
                        <span>
                          {layout?.benches.length ?? 0} bàn · {mappedWcs.length} WC
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeFloor && (
                <div className="pt-2 border-t border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Khu vực vật lý trên {activeFloor.shortLabel} ({activeLayout?.zones.length ?? 0})
                  </div>
                  {(activeLayout?.zones ?? []).map((z) => (
                    <div
                      key={z.id}
                      className="p-2 rounded border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: z.color }}
                        />
                        <span className="truncate font-medium text-slate-800">{z.name}</span>
                      </div>
                      <span className="font-mono-tabular text-[10px] text-slate-500 shrink-0">
                        {z.w}×{z.h}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 mes-scroll text-xs">
              <div className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                Gán Workcenter vào Tầng vật lý bất kỳ mà không làm thay đổi cấu trúc nghiệp vụ <span className="font-medium text-slate-800">Site → Unit → Line/WC</span>.
              </div>
              {siteBuildingWorkcenters.map((wc) => {
                const effFloorId = getEffectiveWcFloorId(wc);
                const unitObj = unitMap.get(wc.unitId);
                const lineObj =
                  wc.parentType === 'LINE' ? lineMap.get(wc.parentId) : undefined;
                return (
                  <div
                    key={wc.id}
                    className="p-2 rounded border border-slate-200 bg-white space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular font-semibold text-slate-900 truncate">
                        {wc.code}
                      </span>
                      <span className="text-[10px] text-slate-500 truncate">
                        {unitObj?.code} · {lineObj ? lineObj.code : 'Ngoài Line'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-700 truncate">{wc.name}</div>
                    <select
                      value={effFloorId}
                      onChange={(e) => handleAssignWcFloor(wc, e.target.value)}
                      className="w-full h-7 px-2 rounded border border-slate-200 bg-slate-50 text-[11px] text-slate-800"
                    >
                      {buildingFloors.map((fl) => (
                        <option key={fl.id} value={fl.id}>
                          {activeBuilding?.code} · {fl.shortLabel} ({fl.name})
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Blueprint Viewport or Floor Layout JSON */}
        <div className="flex-1 overflow-auto p-6 factory-blueprint-bg mes-scroll">
          {showRawJson ? (
            <div className="max-w-4xl mx-auto bg-slate-900 text-slate-100 rounded-lg p-4 border border-slate-800 shadow-sm">
              <div className="text-xs font-medium text-slate-400 mb-2">
                Floor Layout JSON Snapshot · {activeBuilding?.code} · {activeFloor?.shortLabel}
              </div>
              <pre className="text-xs font-mono-tabular overflow-auto max-h-[68vh] leading-relaxed">
                {JSON.stringify(layoutPayload, null, 2)}
              </pre>
            </div>
          ) : activeFloor && activeLayout ? (
            <div
              style={{
                width: activeFloor.canvasWidth,
                height: activeFloor.canvasHeight,
              }}
              className="relative bg-white/95 border border-dashed border-slate-400 rounded-lg shadow-xs"
            >
              <div className="px-3 py-1.5 border-b border-dashed border-slate-300 text-[11px] font-mono-tabular text-slate-600 flex items-center justify-between">
                <span>
                  FLOOR BLUEPRINT · {activeBuilding?.code} · {activeFloor.shortLabel} ({activeFloor.name})
                </span>
                <span className="flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  {activeFloor.isClonedTemplate
                    ? 'Bản sao vật lý (0 công nhân, 0 máy, 0 Bag runtime)'
                    : `${activeLayout.benches.length} dãy bàn · ${floorWorkcenters.length} WC`}
                </span>
              </div>

              {/* Physical Zones */}
              {activeLayout.zones.map((z) => (
                <div
                  key={z.id}
                  style={{
                    left: z.x,
                    top: z.y,
                    width: z.w,
                    height: z.h,
                    borderColor: `${z.color}66`,
                  }}
                  className="absolute border border-dashed rounded bg-slate-50/30 pointer-events-none"
                >
                  <div className="inline-block px-2 py-0.5 text-[10px] font-mono-tabular font-semibold bg-white border-b border-r border-slate-200 text-slate-700">
                    {z.code} · {z.name}
                  </div>
                </div>
              ))}

              {/* Architectural Elements */}
              {activeLayout.elements
                .filter((el) => el.type !== 'DIMENSION')
                .map((el) => (
                  <div
                    key={el.id}
                    style={{ left: el.x, top: el.y, width: el.w, height: el.h }}
                    className="absolute border border-slate-300 bg-slate-100/60 flex items-center justify-center text-[9px] text-slate-500 pointer-events-none"
                  >
                    {el.label}
                  </div>
                ))}

              {/* Physical Benches */}
              {activeLayout.benches.map((b) => (
                <div
                  key={b.id}
                  style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
                  className="absolute border border-slate-500 bg-amber-50/40 flex items-center justify-center text-[10px] font-medium text-slate-700 pointer-events-none"
                >
                  {b.label}
                </div>
              ))}

              {/* Lines (only when not a zero-runtime cloned template) */}
              {floorLines.map((line) => {
                const lBox = activeLayout.lineFrames[line.id] ?? {
                  x: line.x,
                  y: line.y,
                  w: line.w,
                  h: line.h,
                };
                return (
                  <div
                    key={line.id}
                    style={{ left: lBox.x, top: lBox.y, width: lBox.w, height: lBox.h }}
                    className="absolute border border-dashed border-blue-400 bg-blue-50/15 rounded p-1.5 pointer-events-none"
                  >
                    <div className="text-[10px] font-mono-tabular text-blue-800 font-medium">
                      LINE: {line.code}
                    </div>
                  </div>
                );
              })}

              {/* Mapped Workcenters & Seat blueprints (only when not a cloned empty template) */}
              {!activeFloor.isClonedTemplate &&
                floorWorkcenters.map((wc) => {
                  const wcBox = activeLayout.wcFrames[wc.id] ?? {
                    x: wc.x,
                    y: wc.y,
                    w: wc.w,
                    h: wc.h,
                  };
                  const wcSeats = seats.filter((s) => s.wcId === wc.id);
                  return (
                    <div
                      key={wc.id}
                      style={{ left: wcBox.x, top: wcBox.y, width: wcBox.w, height: wcBox.h }}
                      className="absolute border border-slate-400 bg-white/75 rounded p-1.5"
                    >
                      <div className="text-[10px] font-mono-tabular text-slate-800 font-semibold flex justify-between">
                        <span>{wc.code}</span>
                        <span className="text-slate-500">{wc.parentType}</span>
                      </div>
                      {wcSeats.map((seat) => (
                        <div
                          key={seat.id}
                          style={{ left: seat.x, top: seat.y, width: 40, height: 40 }}
                          title={`${seat.code} · rel(${seat.x}, ${seat.y})`}
                          className="absolute border border-dashed border-slate-500 rounded-full bg-slate-50 flex items-center justify-center text-[9px] font-mono-tabular font-semibold text-slate-700"
                        >
                          {seat.code.split('_').pop()}
                        </div>
                      ))}
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">
              Chọn một tòa nhà và tầng để xem Blueprint mặt bằng.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
