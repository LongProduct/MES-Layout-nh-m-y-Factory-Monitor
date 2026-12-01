import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import {
  Machine,
  PageMode,
  ProductionLine,
  ProductionUnit,
  SearchResultItem,
  Seat,
  Workcenter,
  Worker,
} from '../../types/mes';
import { getSeatStatusVisual } from '../../utils/vietnameseSearch';
import { ModeFilterValue, StatusFilterValue } from '../SearchToolbar';

interface FactoryV2ToolbarProps {
  pageMode: PageMode;
  // Compact KPI inputs
  lines: ProductionLine[];
  workcenters: Workcenter[];
  seats: Seat[];
  workers: Worker[];
  machines: Machine[];
  isEmptyScenario: boolean;
  // Search
  query: string;
  onQueryChange: (val: string) => void;
  results: SearchResultItem[];
  activeResultIndex: number;
  hasActiveSearchHighlight: boolean;
  onSelectResult: (result: SearchResultItem, index: number) => void;
  onStepResult: (dir: -1 | 1) => void;
  onClearSearch: () => void;
  // Filters
  statusFilter: StatusFilterValue;
  onChangeStatusFilter: (val: StatusFilterValue) => void;
  modeFilter: ModeFilterValue;
  onChangeModeFilter: (val: ModeFilterValue) => void;
  // Unit & Line moved into Advanced Filter
  units: ProductionUnit[];
  allLines: ProductionLine[];
  selectedUnitId: string;
  selectedLineFilter: string;
  onChangeUnit: (unitId: string) => void;
  onChangeLineFilter: (lineFilter: string) => void;
  onResetAllFilters: () => void;
  // Dispatch mode helper summary
  dispatchSelectedCount?: number;
  onClearDispatchSelection?: () => void;
}

const TYPE_LABEL: Record<SearchResultItem['type'], string> = {
  LINE: 'Line',
  WORKCENTER: 'WC',
  SEAT: 'Seat',
  WORKER: 'Công nhân',
  MACHINE: 'Máy',
  MO: 'Lệnh SX',
  BAG: 'Bag (Demo)',
};

export const FactoryV2Toolbar: React.FC<FactoryV2ToolbarProps> = ({
  pageMode,
  lines,
  workcenters,
  seats,
  workers,
  machines,
  isEmptyScenario,
  query,
  onQueryChange,
  results,
  activeResultIndex,
  hasActiveSearchHighlight,
  onSelectResult,
  onStepResult,
  onClearSearch,
  statusFilter,
  onChangeStatusFilter,
  modeFilter,
  onChangeModeFilter,
  units,
  allLines,
  selectedUnitId,
  selectedLineFilter,
  onChangeUnit,
  onChangeLineFilter,
  onResetAllFilters,
  dispatchSelectedCount = 0,
  onClearDispatchSelection,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [advOpen, setAdvOpen] = useState(false);
  const [kpiDetailsOpen, setKpiDetailsOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const advRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        if (query.trim()) setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (advRef.current && !advRef.current.contains(e.target as Node)) {
        setAdvOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [results]);

  // Compute Compact KPI metrics
  const effectiveSeats = isEmptyScenario ? [] : seats;
  const effectiveWcs = isEmptyScenario ? [] : workcenters;
  const effectiveLines = isEmptyScenario ? [] : lines;
  const activeSeats = effectiveSeats.filter((s) => s.configStatus === 'ACTIVE');

  const statusCounts = { ON: 0, SETUP: 0, IN: 0, OFF: 0, OUT: 0, OTHER: 0 };
  let totalParentBags = 0;
  let totalChildBags = 0;

  for (const seat of effectiveSeats) {
    totalParentBags += seat.bags.length;
    for (const b of seat.bags) totalChildBags += b.childBags.length;
    if (seat.bags.length === 0) continue;
    const { primaryBag, hasMixedUnverifiedRule } = getSeatStatusVisual(seat.bags);
    if (!primaryBag || hasMixedUnverifiedRule) statusCounts.OTHER += 1;
    else if (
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

  const workingWorkers = isEmptyScenario
    ? 0
    : workers.filter((w) => w.status === 'WORKING').length;
  const runningMachines = isEmptyScenario
    ? 0
    : machines.filter((m) => m.runtimeStatus === 'RUNNING' || m.runtimeStatus === 'SETUP').length;

  const unitLines =
    selectedUnitId === 'ALL_IN_SITE'
      ? allLines
      : allLines.filter((l) => l.unitId === selectedUnitId);

  const activeAdvFilterCount =
    (selectedUnitId !== 'ALL_IN_SITE' ? 1 : 0) +
    (selectedLineFilter !== 'ALL' ? 1 : 0) +
    (modeFilter !== 'ALL' ? 1 : 0);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setSearchOpen(false);
      onClearSearch();
      inputRef.current?.blur();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!searchOpen && results.length > 0) setSearchOpen(true);
      else if (results.length > 0) setHighlightedIdx((prev) => (prev + 1) % results.length);
      return;
    }
    if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + results.length) % results.length);
      return;
    }
    if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      const target = results[highlightedIdx] ?? results[0];
      onSelectResult(target, highlightedIdx < results.length ? highlightedIdx : 0);
      setSearchOpen(false);
    }
  };

  return (
    <div className="bg-white border-b border-slate-200 shrink-0">
      {/* Row 1: Ultra-compact single-line KPI Summary + Expandable Distribution */}
      <div className="px-4 py-1.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
          <span className="font-mono-tabular">
            <strong className="text-slate-900">
              {statusCounts.ON + statusCounts.SETUP}/{activeSeats.length}
            </strong>{' '}
            Seat chạy
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            <strong className="text-slate-900">{effectiveLines.length}</strong> Line ·{' '}
            <strong className="text-slate-900">{effectiveWcs.length}</strong> WC
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
          <span className="font-mono-tabular hidden sm:inline">
            <strong className="text-slate-900">{workingWorkers}</strong> NV làm
          </span>
          <span className="text-slate-300 hidden md:inline" aria-hidden="true">·</span>
          <span className="font-mono-tabular hidden md:inline">
            <strong className="text-slate-900">{runningMachines}/{isEmptyScenario ? 0 : machines.length}</strong> Máy
          </span>
          <span className="text-slate-300 hidden lg:inline" aria-hidden="true">·</span>
          <span className="font-mono-tabular hidden lg:inline">
            <strong className="text-slate-900">{totalParentBags}</strong> Bag ({totalChildBags} con)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden xl:flex items-center gap-2.5 text-[11px] font-mono-tabular text-slate-600">
            <span>
              <span className="text-green-700 font-semibold">ON</span> {statusCounts.ON}
            </span>
            <span>
              <span className="text-blue-700 font-semibold">SETUP</span> {statusCounts.SETUP}
            </span>
            <span>
              <span className="text-amber-600 font-semibold">IN</span> {statusCounts.IN}
            </span>
            <span>
              <span className="text-orange-600 font-semibold">OFF</span> {statusCounts.OFF}
            </span>
            <span>
              <span className="text-slate-600 font-semibold">OUT</span> {statusCounts.OUT}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setKpiDetailsOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
          >
            <BarChart3 className="w-3 h-3" />
            <span>Tỷ trọng</span>
            {kpiDetailsOpen ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {kpiDetailsOpen && (
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px]">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-slate-500">Phân bổ trạng thái Seat:</span>
            <div className="w-64 h-2 bg-slate-200 rounded-sm overflow-hidden flex">
              {effectiveSeats.length > 0 && (
                <>
                  <div style={{ width: `${(statusCounts.ON / effectiveSeats.length) * 100}%` }} className="bg-green-600 h-full" />
                  <div style={{ width: `${(statusCounts.SETUP / effectiveSeats.length) * 100}%` }} className="bg-blue-600 h-full" />
                  <div style={{ width: `${(statusCounts.IN / effectiveSeats.length) * 100}%` }} className="bg-yellow-500 h-full" />
                  <div style={{ width: `${(statusCounts.OFF / effectiveSeats.length) * 100}%` }} className="bg-orange-600 h-full" />
                  <div style={{ width: `${(statusCounts.OUT / effectiveSeats.length) * 100}%` }} className="bg-slate-500 h-full" />
                </>
              )}
            </div>
            <span className="font-mono-tabular text-slate-600">
              ON {statusCounts.ON} · SETUP {statusCounts.SETUP} · IN {statusCounts.IN} · OFF {statusCounts.OFF} · OUT {statusCounts.OUT}
            </span>
          </div>
          <span className="text-slate-400">Số liệu theo phạm vi mặt bằng đang chọn</span>
        </div>
      )}

      {/* Row 2: Contextual Mode-Aware Toolbar (Search + Compact Status + Advanced Filter) */}
      <div className="px-4 py-1.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Search */}
        <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-md" ref={searchRef}>
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => {
                if (query.trim()) setSearchOpen(true);
              }}
              onChange={(e) => {
                const v = e.target.value;
                onQueryChange(v);
                if (v.trim()) setSearchOpen(true);
                else {
                  setSearchOpen(false);
                  onClearSearch();
                }
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Tìm Line, WC, Seat, NV, Máy, MO, Bag (Ctrl+F)..."
              aria-label="Tìm kiếm xuyên tầng"
              className="w-full h-7 pl-8 pr-7 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  onClearSearch();
                  setSearchOpen(false);
                  inputRef.current?.focus();
                }}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {searchOpen && query.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-40 max-h-72 overflow-y-auto mes-scroll">
                {results.length === 0 ? (
                  <div className="px-3 py-4 text-xs text-slate-500 text-center">
                    Không tìm thấy kết quả cho “{query.trim()}”.
                  </div>
                ) : (
                  <ul role="listbox">
                    {results.map((item, idx) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          onClick={() => {
                            onSelectResult(item, idx);
                            setSearchOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 border-b border-slate-100 last:border-b-0 ${
                            idx === highlightedIdx ? 'bg-blue-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className="font-mono-tabular font-semibold text-slate-900">
                                {item.code}
                              </span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="text-slate-800 truncate">{item.title}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                          </div>
                          <span className="text-[11px] text-slate-500 shrink-0">
                            {TYPE_LABEL[item.type]}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {hasActiveSearchHighlight && results.length > 0 && (
            <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded-md px-1 h-7 shrink-0">
              <span className="text-[11px] font-mono-tabular text-slate-700 px-1">
                {activeResultIndex + 1}/{results.length}
              </span>
              <button
                type="button"
                onClick={() => onStepResult(-1)}
                aria-label="Kết quả trước"
                className="p-0.5 rounded hover:bg-slate-100 text-slate-600"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onStepResult(1)}
                aria-label="Kết quả tiếp"
                className="p-0.5 rounded hover:bg-slate-100 text-slate-600"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClearSearch}
                className="text-[11px] text-slate-500 hover:text-slate-900 px-1"
              >
                Reset
              </button>
            </div>
          )}
        </div>

        {/* Right: Mode-contextual controls + Quick Status + Advanced Filter */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pageMode === 'DISPATCH' && (
            <div className="flex items-center gap-2 pr-1 text-xs">
              <span className="text-emerald-800 font-medium">
                Điều phối trực tiếp trên bản đồ
              </span>
              {dispatchSelectedCount > 0 && onClearDispatchSelection && (
                <button
                  type="button"
                  onClick={onClearDispatchSelection}
                  className="px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-medium hover:bg-emerald-100"
                >
                  Bỏ chọn ({dispatchSelectedCount})
                </button>
              )}
            </div>
          )}

          {/* Compact Status Select (replaces 8 wide buttons) */}
          <select
            aria-label="Lọc theo trạng thái thực thi"
            value={statusFilter}
            onChange={(e) => onChangeStatusFilter(e.target.value as StatusFilterValue)}
            className="h-7 px-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="ALL">Trạng thái: Tất cả</option>
            <option value="ON">ON (Đang làm)</option>
            <option value="SETUP">SETUP (Chuẩn bị)</option>
            <option value="IN">IN (Nhận Bag)</option>
            <option value="OFF">OFF (Dừng)</option>
            <option value="OUT">OUT (Hoàn tất)</option>
            <option value="UNVERIFIED">Chưa xác minh</option>
            <option value="EMPTY">Seat trống</option>
          </select>

          {/* Advanced Filter Popover: Unit, Line, Execution Mode */}
          <div className="relative" ref={advRef}>
            <button
              type="button"
              onClick={() => setAdvOpen((v) => !v)}
              aria-expanded={advOpen}
              className={`flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                advOpen || activeAdvFilterCount > 0
                  ? 'bg-blue-50 border-blue-200 text-blue-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Bộ lọc nâng cao</span>
              {activeAdvFilterCount > 0 && (
                <span className="font-mono-tabular font-semibold">· {activeAdvFilterCount}</span>
              )}
            </button>

            {advOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-76 bg-white border border-slate-200 rounded-lg shadow-lg p-3.5 z-40 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">Bộ lọc nâng cao</span>
                  {activeAdvFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllFilters();
                      }}
                      className="text-[11px] text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Đặt lại tất cả
                    </button>
                  )}
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    Phân xưởng (Production Unit)
                  </span>
                  <select
                    value={selectedUnitId}
                    onChange={(e) => onChangeUnit(e.target.value)}
                    className="w-full h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
                  >
                    <option value="ALL_IN_SITE">Tất cả Xưởng trong phạm vi</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} · {u.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    Dây chuyền (Production Line)
                  </span>
                  <select
                    value={selectedLineFilter}
                    onChange={(e) => onChangeLineFilter(e.target.value)}
                    className="w-full h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
                  >
                    <option value="ALL">Tất cả khu vực / Line</option>
                    <option value="NO_LINE">Ngoài Line (Trực thuộc Unit)</option>
                    {unitLines.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.code} · {l.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    Chế độ thực thi (Execution Mode)
                  </span>
                  <select
                    value={modeFilter}
                    onChange={(e) => onChangeModeFilter(e.target.value as ModeFilterValue)}
                    className="w-full h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
                  >
                    <option value="ALL">Tất cả chế độ</option>
                    <option value="HUMAN_ONLY">HUMAN_ONLY (Thủ công)</option>
                    <option value="HUMAN_MACHINE">HUMAN_MACHINE (Máy &amp; Người)</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
