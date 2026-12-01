import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  FolderX,
  Maximize2,
  Minimize2,
  Monitor,
  PanelLeft,
  Pause,
  PencilRuler,
  Play,
  Send,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  Building,
  DemoScenario,
  Floor,
  PageMode,
  PhysicalViewMode,
  Site,
} from '../../types/mes';

interface FactoryV2HeaderProps {
  sites: Site[];
  buildings: Building[];
  buildingFloors: Floor[];
  selectedSiteId: string;
  selectedBuildingId: string;
  selectedFloorId: string;
  physicalViewMode: PhysicalViewMode;
  pageMode: PageMode;
  demoScenario: DemoScenario;
  isFullscreen: boolean;
  explorerOpen: boolean;
  resourcePanelOpen: boolean;
  isSimulationPlaying: boolean;
  animationsPaused: boolean;
  prefersReducedMotion: boolean;
  isObjectLibraryOpen: boolean;
  onChangeSite: (siteId: string) => void;
  onChangeBuilding: (buildingId: string) => void;
  onSelectFloor: (floorId: string) => void;
  onChangePhysicalViewMode: (mode: PhysicalViewMode) => void;
  onChangePageMode: (mode: PageMode) => void;
  onChangeDemoScenario: (scenario: DemoScenario) => void;
  onToggleFullscreen: () => void;
  onToggleExplorer: () => void;
  onToggleResourcePanel: () => void;
  onToggleSimulation: () => void;
  onToggleAnimationsPaused: () => void;
  onToggleObjectLibrary: () => void;
}

export const FactoryV2Header: React.FC<FactoryV2HeaderProps> = ({
  sites,
  buildings,
  buildingFloors,
  selectedSiteId,
  selectedBuildingId,
  selectedFloorId,
  physicalViewMode,
  pageMode,
  demoScenario,
  isFullscreen,
  explorerOpen,
  resourcePanelOpen,
  isSimulationPlaying,
  animationsPaused,
  prefersReducedMotion,
  isObjectLibraryOpen,
  onChangeSite,
  onChangeBuilding,
  onSelectFloor,
  onChangePhysicalViewMode,
  onChangePageMode,
  onChangeDemoScenario,
  onToggleFullscreen,
  onToggleExplorer,
  onToggleResourcePanel,
  onToggleSimulation,
  onToggleAnimationsPaused,
  onToggleObjectLibrary,
}) => {
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const demoMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!demoMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (demoMenuRef.current && !demoMenuRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [demoMenuOpen]);

  // Unified scope value for Floor / View selector
  const floorViewValue =
    physicalViewMode === 'SITE_OVERVIEW'
      ? '__SITE__'
      : physicalViewMode === 'BUILDING_OVERVIEW'
      ? '__BUILDING__'
      : selectedFloorId;

  const handleFloorViewChange = (val: string) => {
    if (val === '__SITE__') {
      onChangePhysicalViewMode('SITE_OVERVIEW');
    } else if (val === '__BUILDING__') {
      onChangePhysicalViewMode('BUILDING_OVERVIEW');
    } else {
      onChangePhysicalViewMode('FLOOR_LAYOUT');
      onSelectFloor(val);
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
      {/* Left: Explorer Toggle + Title + Unified Scope Group (Site · Building · Floor) */}
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        {pageMode === 'MONITOR' && !isObjectLibraryOpen && (
          <button
            type="button"
            onClick={onToggleExplorer}
            title={explorerOpen ? 'Thu gọn Layout Explorer' : 'Mở Layout Explorer'}
            aria-label={explorerOpen ? 'Thu gọn Layout Explorer' : 'Mở Layout Explorer'}
            className={`p-1.5 rounded-md border text-xs transition-colors shrink-0 ${
              explorerOpen
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}

        <h1 className="text-sm font-display font-semibold text-slate-900 tracking-tight whitespace-nowrap">
          Layout nhà máy 2
        </h1>

        <div className="h-4 w-px bg-slate-200 hidden sm:block shrink-0" />

        {/* Unified Scope Selection Group: Site · Building · Floor */}
        <div
          role="group"
          aria-label="Phạm vi Site, Tòa nhà và Tầng"
          className="inline-flex items-center border border-slate-200 rounded-md bg-slate-50/70 divide-x divide-slate-200 overflow-hidden"
        >
          <select
            aria-label="Chọn Site"
            value={selectedSiteId}
            onChange={(e) => onChangeSite(e.target.value)}
            className="h-7 px-2 text-xs font-medium bg-transparent text-slate-800 hover:bg-white focus:outline-none max-w-[148px]"
          >
            <option value="ALL_SITES">Tất cả Site (3)</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Chọn Tòa nhà"
            value={selectedBuildingId}
            onChange={(e) => onChangeBuilding(e.target.value)}
            className="h-7 px-2 text-xs font-medium bg-transparent text-slate-800 hover:bg-white focus:outline-none max-w-[140px]"
          >
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} · {b.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Chọn Tầng hoặc Tổng quan"
            value={floorViewValue}
            onChange={(e) => handleFloorViewChange(e.target.value)}
            className="h-7 px-2 text-xs font-medium bg-transparent text-slate-900 hover:bg-white focus:outline-none max-w-[155px]"
          >
            <option value="__SITE__">Tổng quan Site</option>
            <option value="__BUILDING__">Tổng quan Tòa nhà</option>
            {buildingFloors.map((fl) => (
              <option key={fl.id} value={fl.id}>
                {fl.shortLabel} · {fl.name.replace(/^Tầng \d+\s*·\s*/, '')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: 3 Operating Modes + Mode-Contextual Actions + Demo Settings + Fullscreen */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {/* 3 Operating Modes */}
        <div
          className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
          role="tablist"
          aria-label="Chế độ vận hành"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isObjectLibraryOpen && pageMode === 'MONITOR'}
            onClick={() => onChangePageMode('MONITOR')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              !isObjectLibraryOpen && pageMode === 'MONITOR'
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
            aria-selected={!isObjectLibraryOpen && pageMode === 'DISPATCH'}
            onClick={() => onChangePageMode('DISPATCH')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              !isObjectLibraryOpen && pageMode === 'DISPATCH'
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
            aria-selected={!isObjectLibraryOpen && pageMode === 'BUILDER'}
            onClick={() => onChangePageMode('BUILDER')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              !isObjectLibraryOpen && pageMode === 'BUILDER'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PencilRuler className="w-3.5 h-3.5" />
            <span>Chỉnh sửa</span>
          </button>
        </div>

        {/* Mode-specific primary quick actions */}
        {!isObjectLibraryOpen && pageMode !== 'BUILDER' && (
          <button
            type="button"
            onClick={onToggleResourcePanel}
            className={`flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              resourcePanelOpen
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Nguồn lực</span>
          </button>
        )}

        {/* Consolidated Demo Settings Popover (Simulation, Motion, Connection Scenario) */}
        {!isObjectLibraryOpen && pageMode !== 'BUILDER' && (
          <div className="relative" ref={demoMenuRef}>
            <button
              type="button"
              onClick={() => setDemoMenuOpen((v) => !v)}
              aria-expanded={demoMenuOpen}
              className={`flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                demoScenario === 'DISCONNECTED'
                  ? 'bg-orange-50 border-orange-200 text-orange-800'
                  : demoMenuOpen
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Demo Settings</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {demoMenuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-68 bg-white border border-slate-200 rounded-lg shadow-lg p-3 z-40 space-y-3 text-xs">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Mô phỏng &amp; Chuyển động
                  </div>
                  <button
                    type="button"
                    disabled={demoScenario !== 'LIVE'}
                    onClick={onToggleSimulation}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 hover:bg-slate-50 flex items-center justify-between text-slate-800 disabled:opacity-45"
                  >
                    <span className="flex items-center gap-1.5">
                      {isSimulationPlaying && demoScenario === 'LIVE' ? (
                        <Pause className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Play className="w-3.5 h-3.5 text-slate-600" />
                      )}
                      <span>Mô phỏng dữ liệu trực tiếp</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-500">
                      {isSimulationPlaying && demoScenario === 'LIVE' ? 'Đang chạy' : 'Tạm dừng'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={prefersReducedMotion}
                    onClick={onToggleAnimationsPaused}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 hover:bg-slate-50 flex items-center justify-between text-slate-800 disabled:opacity-45"
                  >
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                      <span>Hiệu ứng Motion</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-500">
                      {prefersReducedMotion
                        ? 'Theo OS'
                        : animationsPaused
                        ? 'Đang tắt'
                        : 'Bật'}
                    </span>
                  </button>
                </div>

                <div className="border-t border-slate-100" />

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Mô phỏng trạng thái kết nối
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    <button
                      type="button"
                      onClick={() => onChangeDemoScenario('LIVE')}
                      className={`w-full px-2.5 py-1.5 rounded text-left flex items-center gap-2 border ${
                        demoScenario === 'LIVE'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
                          : 'border-transparent hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Trực tuyến (LIVE)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeDemoScenario('DISCONNECTED')}
                      className={`w-full px-2.5 py-1.5 rounded text-left flex items-center gap-2 border ${
                        demoScenario === 'DISCONNECTED'
                          ? 'bg-orange-50 border-orange-200 text-orange-900 font-medium'
                          : 'border-transparent hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <WifiOff className="w-3.5 h-3.5 text-orange-600" />
                      <span>Mất kết nối dữ liệu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeDemoScenario('EMPTY_LAYOUT')}
                      className={`w-full px-2.5 py-1.5 rounded text-left flex items-center gap-2 border ${
                        demoScenario === 'EMPTY_LAYOUT'
                          ? 'bg-slate-100 border-slate-300 text-slate-900 font-medium'
                          : 'border-transparent hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <FolderX className="w-3.5 h-3.5 text-slate-500" />
                      <span>Mặt bằng trống</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Object Library Design Review Toggle */}
        <button
          type="button"
          onClick={onToggleObjectLibrary}
          title="Duyệt bộ Object Library & Playground"
          className={`flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            isObjectLibraryOpen
              ? 'bg-slate-900 border-slate-900 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Shapes className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Object Library</span>
        </button>

        {/* Fullscreen toggle */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          className="flex items-center gap-1 h-7 px-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </header>
  );
};
