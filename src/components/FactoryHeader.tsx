import React from 'react';
import {
  Maximize2,
  Minimize2,
  Monitor,
  PencilRuler,
  Wifi,
  WifiOff,
  FolderX,
  Users,
  PanelLeft,
  Play,
  Pause,
  Send,
  Sparkles,
  Shapes,
} from 'lucide-react';
import {
  Building,
  DemoScenario,
  PageMode,
  PhysicalViewMode,
  ProductionLine,
  ProductionUnit,
  Site,
} from '../types/mes';

interface FactoryHeaderProps {
  sites: Site[];
  buildings: Building[];
  units: ProductionUnit[];
  lines: ProductionLine[];
  selectedSiteId: string;
  selectedBuildingId: string;
  physicalViewMode: PhysicalViewMode;
  selectedUnitId: string;
  selectedLineFilter: string; // 'ALL' | 'NO_LINE' | lineId
  pageMode: PageMode;
  demoScenario: DemoScenario;
  isFullscreen: boolean;
  explorerOpen: boolean;
  resourcePanelOpen: boolean;
  isSimulationPlaying: boolean;
  animationsPaused: boolean;
  prefersReducedMotion: boolean;
  onChangeSite: (siteId: string) => void;
  onChangeBuilding: (buildingId: string) => void;
  onChangePhysicalViewMode: (mode: PhysicalViewMode) => void;
  onChangeUnit: (unitId: string) => void;
  onChangeLineFilter: (lineFilter: string) => void;
  onChangePageMode: (mode: PageMode) => void;
  onChangeDemoScenario: (scenario: DemoScenario) => void;
  onToggleFullscreen: () => void;
  onToggleExplorer: () => void;
  onToggleResourcePanel: () => void;
  onToggleSimulation: () => void;
  onToggleAnimationsPaused: () => void;
  isObjectLibraryOpen?: boolean;
  onToggleObjectLibrary?: () => void;
}

export const FactoryHeader: React.FC<FactoryHeaderProps> = ({
  sites,
  buildings,
  units,
  lines,
  selectedSiteId,
  selectedBuildingId,
  physicalViewMode,
  selectedUnitId,
  selectedLineFilter,
  pageMode,
  demoScenario,
  isFullscreen,
  explorerOpen,
  resourcePanelOpen,
  isSimulationPlaying,
  animationsPaused,
  prefersReducedMotion,
  onChangeSite,
  onChangeBuilding,
  onChangePhysicalViewMode,
  onChangeUnit,
  onChangeLineFilter,
  onChangePageMode,
  onChangeDemoScenario,
  onToggleFullscreen,
  onToggleExplorer,
  onToggleResourcePanel,
  onToggleSimulation,
  onToggleAnimationsPaused,
  isObjectLibraryOpen = false,
  onToggleObjectLibrary,
}) => {
  const unitLines =
    selectedUnitId === 'ALL_IN_SITE'
      ? lines
      : lines.filter((l) => l.unitId === selectedUnitId);

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
      {/* Left: Title + Hierarchy Scope Selectors */}
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleExplorer}
            title={explorerOpen ? 'Ẩn Layout Explorer' : 'Mở Layout Explorer'}
            className={`p-1.5 rounded-md border text-xs transition-colors ${
              explorerOpen
                ? 'bg-slate-100 border-slate-300 text-slate-900'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <h1 className="text-base font-display font-semibold text-slate-900 tracking-tight whitespace-nowrap">
            Layout nhà máy
          </h1>
        </div>

        <div className="h-5 w-px bg-slate-200 hidden sm:block shrink-0" />

        {/* Scope selectors: Site -> Building -> View Mode | Business Unit -> Line */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="scope-site">
            Chọn Site
          </label>
          <select
            id="scope-site"
            value={selectedSiteId}
            onChange={(e) => onChangeSite(e.target.value)}
            className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 max-w-[205px]"
          >
            <option value="ALL_SITES">Tất cả Site (SEVAGO · 3 Site)</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>

          {/* Building Selector (Physical Hierarchy) */}
          <label className="sr-only" htmlFor="scope-building">
            Chọn Tòa nhà
          </label>
          <select
            id="scope-building"
            value={selectedBuildingId}
            onChange={(e) => onChangeBuilding(e.target.value)}
            className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 max-w-[205px]"
          >
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} · {b.name} ({b.floorIds.length} tầng)
              </option>
            ))}
          </select>

          {/* Physical View Level Segmented Control */}
          {pageMode !== 'BUILDER' && (
            <div
              role="group"
              aria-label="Cấp độ mặt bằng vật lý"
              className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
            >
              {(
                [
                  { id: 'SITE_OVERVIEW', label: 'Site' },
                  { id: 'BUILDING_OVERVIEW', label: 'Tòa nhà' },
                  { id: 'FLOOR_LAYOUT', label: 'Mặt bằng Tầng' },
                ] as { id: PhysicalViewMode; label: string }[]
              ).map((vm) => (
                <button
                  key={vm.id}
                  type="button"
                  onClick={() => onChangePhysicalViewMode(vm.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    physicalViewMode === vm.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {vm.label}
                </button>
              ))}
            </div>
          )}

          <label className="sr-only" htmlFor="scope-unit">
            Chọn Production Unit
          </label>
          <select
            id="scope-unit"
            value={selectedUnitId}
            onChange={(e) => onChangeUnit(e.target.value)}
            className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 max-w-[215px]"
          >
            <option value="ALL_IN_SITE">
              {selectedSiteId === 'ALL_SITES'
                ? 'Tất cả 12 Xưởng (600 Seat)'
                : 'Tất cả Xưởng trong phạm vi'}
            </option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code} · {u.name}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="scope-line">
            Lọc theo Dây chuyền
          </label>
          <select
            id="scope-line"
            value={selectedLineFilter}
            onChange={(e) => onChangeLineFilter(e.target.value)}
            className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 max-w-[190px]"
          >
            <option value="ALL">Line: Tất cả khu vực</option>
            <option value="NO_LINE">Ngoài Line (Trực thuộc Unit)</option>
            {unitLines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} · {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: Simulation Controls, Demo State Switcher, Mode Tabs, Resource Toggle, Toàn màn hình */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {/* Simulation Play/Pause + Motion Toggle */}
        {pageMode !== 'BUILDER' && (
          <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              disabled={demoScenario !== 'LIVE'}
              onClick={onToggleSimulation}
              title={
                demoScenario !== 'LIVE'
                  ? 'Chỉ chạy mô phỏng khi ở trạng thái Trực tuyến'
                  : isSimulationPlaying
                  ? 'Tạm dừng mô phỏng dữ liệu trực tiếp'
                  : 'Tiếp tục mô phỏng dữ liệu trực tiếp'
              }
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
                isSimulationPlaying && demoScenario === 'LIVE'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isSimulationPlaying && demoScenario === 'LIVE' ? (
                <>
                  <Pause className="w-3 h-3" />
                  <span>Tạm dừng mô phỏng</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  <span>Chạy mô phỏng</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAnimationsPaused}
              disabled={prefersReducedMotion}
              title={
                prefersReducedMotion
                  ? 'Hệ điều hành đang bật chế độ Giảm chuyển động (prefers-reduced-motion)'
                  : animationsPaused
                  ? 'Bật lại hiệu ứng chuyển động trên Canvas'
                  : 'Tạm dừng hiệu ứng chuyển động (Pause Animation)'
              }
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 ${
                !animationsPaused && !prefersReducedMotion
                  ? 'text-slate-700 hover:text-slate-900'
                  : 'bg-white text-amber-700 shadow-xs'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>
                {prefersReducedMotion
                  ? 'Giảm Motion (OS)'
                  : animationsPaused
                  ? 'Đang tắt Motion'
                  : 'Hiệu ứng: Bật'}
              </span>
            </button>
          </div>
        )}

        {/* Demo State Switcher for Phase 1 validation */}
        <div
          className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
          role="group"
          aria-label="Mô phỏng trạng thái kết nối và dữ liệu"
        >
          <button
            type="button"
            onClick={() => onChangeDemoScenario('LIVE')}
            className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              demoScenario === 'LIVE'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wifi className="w-3 h-3 text-emerald-600" />
            <span>Trực tuyến</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDemoScenario('DISCONNECTED')}
            className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              demoScenario === 'DISCONNECTED'
                ? 'bg-white text-orange-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <WifiOff className="w-3 h-3 text-orange-600" />
            <span>Mất kết nối</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDemoScenario('EMPTY_LAYOUT')}
            className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              demoScenario === 'EMPTY_LAYOUT'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderX className="w-3 h-3 text-slate-500" />
            <span>Trống</span>
          </button>
        </div>

        {/* Mode Switch: Giám sát (Monitor) | Điều phối (Dispatch) | Chỉnh sửa (Edit Layout) */}
        <div
          className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
          role="tablist"
          aria-label="Chế độ trang Layout nhà máy"
        >
          <button
            type="button"
            role="tab"
            aria-selected={pageMode === 'MONITOR'}
            onClick={() => onChangePageMode('MONITOR')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              pageMode === 'MONITOR'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Giám sát</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pageMode === 'DISPATCH'}
            onClick={() => onChangePageMode('DISPATCH')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              pageMode === 'DISPATCH'
                ? 'bg-emerald-700 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Điều phối</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pageMode === 'BUILDER'}
            onClick={() => onChangePageMode('BUILDER')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              pageMode === 'BUILDER'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PencilRuler className="w-3.5 h-3.5" />
            <span>Chỉnh sửa</span>
          </button>
        </div>

        {/* Toggle Resource Panel */}
        <button
          type="button"
          onClick={onToggleResourcePanel}
          className={`flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            resourcePanelOpen
              ? 'bg-blue-50 border-blue-200 text-blue-700'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Nguồn lực</span>
        </button>

        {/* Internal Object Library & Playground Review */}
        {onToggleObjectLibrary && (
          <button
            type="button"
            onClick={onToggleObjectLibrary}
            className={`flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              isObjectLibraryOpen
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Shapes className="w-3.5 h-3.5" />
            <span>Object Library</span>
          </button>
        )}

        {/* Fullscreen toggle */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Thoát toàn màn hình</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Toàn màn hình</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

