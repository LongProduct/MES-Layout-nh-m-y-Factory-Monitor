import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Cpu,
  GripVertical,
  Package,
  Search,
  Square,
  Users,
} from 'lucide-react';
import {
  DispatchPendingBag,
  Machine,
  Workcenter,
  Worker,
} from '../types/mes';
import { normalizeVietnamese } from '../utils/vietnameseSearch';
import { MachineIllustration2D, WorkerAvatar } from './ResourceVisuals';

interface DispatchBagQueuePanelProps {
  pendingBags: DispatchPendingBag[];
  selectedBagIds: string[];
  workcentersInScope: Workcenter[];
  availableWorkers: Worker[];
  availableMachines: Machine[];
  selectedResourceDrag: { kind: 'WORKER' | 'MACHINE'; id: string } | null;
  onToggleBag: (bagId: string) => void;
  onSetSelectedBagIds: (bagIds: string[]) => void;
  onSelectResourceForAssign: (res: { kind: 'WORKER' | 'MACHINE'; id: string } | null) => void;
}

export const DispatchBagQueuePanel: React.FC<DispatchBagQueuePanelProps> = ({
  pendingBags,
  selectedBagIds,
  workcentersInScope,
  availableWorkers,
  availableMachines,
  selectedResourceDrag,
  onToggleBag,
  onSetSelectedBagIds,
  onSelectResourceForAssign,
}) => {
  const [leftTab, setLeftTab] = useState<'BAGS' | 'RESOURCES'>('BAGS');
  const [searchText, setSearchText] = useState('');
  const [operationFilter, setOperationFilter] = useState<string>('ALL');
  const [scopeOnly, setScopeOnly] = useState<boolean>(true);
  const [resFilterType, setResFilterType] = useState<'ALL' | 'WORKER' | 'MACHINE'>('ALL');

  const selectedSet = useMemo(() => new Set(selectedBagIds), [selectedBagIds]);
  const scopeOps = useMemo(
    () => new Set(workcentersInScope.map((w) => w.operationName)),
    [workcentersInScope]
  );

  const allOperations = useMemo(() => {
    const set = new Set<string>();
    pendingBags.forEach((b) => set.add(b.operationName));
    workcentersInScope.forEach((w) => set.add(w.operationName));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [pendingBags, workcentersInScope]);

  const q = normalizeVietnamese(searchText);

  const filteredBags = useMemo(() => {
    return pendingBags.filter((bag) => {
      if (scopeOnly && scopeOps.size > 0 && !scopeOps.has(bag.operationName)) {
        return false;
      }
      if (operationFilter !== 'ALL' && bag.operationName !== operationFilter) {
        return false;
      }
      if (q) {
        const hay = normalizeVietnamese(
          `${bag.code} ${bag.moCode} ${bag.productName} ${bag.operationName}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pendingBags, scopeOnly, scopeOps, operationFilter, q]);

  const filteredWorkers = useMemo(() => {
    if (resFilterType === 'MACHINE') return [];
    return availableWorkers
      .filter((w) => !w.isAbsentToday && w.status !== 'ABSENT')
      .filter((w) =>
        q
          ? normalizeVietnamese(`${w.code} ${w.fullName} ${w.orgUnit}`).includes(q)
          : true
      )
      .slice(0, 45);
  }, [availableWorkers, resFilterType, q]);

  const filteredMachines = useMemo(() => {
    if (resFilterType === 'WORKER') return [];
    return availableMachines
      .filter((m) => m.runtimeStatus !== 'MAINTENANCE' && m.runtimeStatus !== 'OFFLINE')
      .filter((m) =>
        q
          ? normalizeVietnamese(`${m.assetCode} ${m.name} ${m.machineGroup}`).includes(q)
          : true
      )
      .slice(0, 45);
  }, [availableMachines, resFilterType, q]);

  const allFilteredSelected =
    filteredBags.length > 0 && filteredBags.every((b) => selectedSet.has(b.id));

  const handleSelectSameOpBags = () => {
    if (allFilteredSelected) {
      onSetSelectedBagIds([]);
      return;
    }
    const targetOp =
      operationFilter !== 'ALL' ? operationFilter : filteredBags[0]?.operationName;
    if (!targetOp) return;
    onSetSelectedBagIds(
      filteredBags.filter((b) => b.operationName === targetOp).map((b) => b.id)
    );
  };

  return (
    <aside
      aria-label="Hàng chờ điều phối"
      className="w-80 bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-hidden"
    >
      {/* Top Mode Header & Tabs */}
      <div className="px-3 pt-2.5 pb-2 border-b border-slate-200 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-display font-semibold text-slate-900">
            Hàng chờ Điều phối
          </span>
          <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-medium text-amber-800">
            Demo
          </span>
        </div>

        <div
          role="tablist"
          className="grid grid-cols-2 p-0.5 bg-slate-100 rounded-md border border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={leftTab === 'BAGS'}
            onClick={() => setLeftTab('BAGS')}
            className={`flex items-center justify-center gap-1.5 py-1 text-[11px] font-medium rounded transition-colors ${
              leftTab === 'BAGS'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Bag chờ ({filteredBags.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={leftTab === 'RESOURCES'}
            onClick={() => setLeftTab('RESOURCES')}
            className={`flex items-center justify-center gap-1.5 py-1 text-[11px] font-medium rounded transition-colors ${
              leftTab === 'RESOURCES'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Gán Seat (UC-05)</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={
              leftTab === 'BAGS'
                ? 'Tìm Bag, MO, sản phẩm...'
                : 'Tìm mã NV, tên, mã máy...'
            }
            className="w-full h-8 pl-8 pr-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500"
          />
        </div>

        {leftTab === 'BAGS' ? (
          <div className="space-y-1.5">
            <select
              aria-label="Lọc theo công đoạn"
              value={operationFilter}
              onChange={(e) => setOperationFilter(e.target.value)}
              className="w-full h-7 px-2 text-[11px] font-medium bg-white border border-slate-200 rounded text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">Tất cả công đoạn</option>
              {allOperations.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={scopeOnly}
                  onChange={(e) => setScopeOnly(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Theo tầng đang xem</span>
              </label>

              {filteredBags.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectSameOpBags}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  {allFilteredSelected ? 'Bỏ chọn' : 'Chọn nhanh 1 CĐ'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'ALL', label: 'Tất cả' },
                { id: 'WORKER', label: `Công nhân (${filteredWorkers.length})` },
                { id: 'MACHINE', label: `Máy (${filteredMachines.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setResFilterType(t.id)}
                className={`px-2 py-1 text-[10px] font-medium rounded border transition-colors ${
                  resFilterType === t.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Selected Summary Strip */}
      {leftTab === 'BAGS' && selectedBagIds.length > 0 && (
        <div className="px-3 py-1.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 text-[11px] text-emerald-900 shrink-0">
          <span>
            Đã chọn <strong className="font-mono-tabular">{selectedBagIds.length}</strong> Bag ·
            Click hoặc kéo thả vào Seat sáng xanh
          </span>
          <button
            type="button"
            onClick={() => onSetSelectedBagIds([])}
            className="text-emerald-700 hover:underline font-medium shrink-0"
          >
            Xóa
          </button>
        </div>
      )}

      {/* List Content */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 mes-scroll">
        {leftTab === 'BAGS' ? (
          filteredBags.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-500">
              Không có Bag chờ phù hợp bộ lọc ở tầng này. Thử bỏ chọn “Theo tầng đang xem”.
            </div>
          ) : (
            filteredBags.map((bag) => {
              const isSelected = selectedSet.has(bag.id);
              return (
                <div
                  key={bag.id}
                  draggable
                  onDragStart={(e) => {
                    const dragIds =
                      isSelected && selectedBagIds.length > 0 ? selectedBagIds : [bag.id];
                    if (!isSelected) {
                      onSetSelectedBagIds([bag.id]);
                    }
                    e.dataTransfer.setData(
                      'application/x-sevago-dispatch',
                      JSON.stringify({ kind: 'BAG', bagIds: dragIds })
                    );
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onClick={() => onToggleBag(bag.id)}
                  className={`group rounded-lg border p-2.5 cursor-pointer transition-all select-none ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBag(bag.id);
                      }}
                      aria-label={`Chọn Bag ${bag.code}`}
                      className="mt-0.5 text-slate-500 hover:text-emerald-600 shrink-0"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono-tabular text-xs font-semibold text-slate-900 truncate">
                          {bag.code}
                        </span>
                        <span
                          className={`px-1.5 py-px rounded text-[9px] font-semibold shrink-0 ${
                            bag.priority === 'URGENT'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : bag.priority === 'HIGH'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {bag.priority === 'URGENT'
                            ? 'Khẩn'
                            : bag.priority === 'HIGH'
                            ? 'Cao'
                            : 'Thường'}
                        </span>
                      </div>

                      <div className="text-[11px] font-medium text-slate-800 truncate">
                        {bag.productName}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                        <span className="truncate font-medium text-blue-700">
                          {bag.operationName.split('·')[0].trim()}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          {bag.moCode} · SL {bag.quantity}/{bag.targetQty}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="font-mono-tabular">{bag.requiredMode}</span>
                        <span>Chờ {bag.waitingMinutes}p</span>
                      </div>
                    </div>

                    <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 shrink-0 mt-0.5" />
                  </div>
                </div>
              );
            })
          )
        ) : (
          /* Resource Pool for Drag & Drop / Click-to-Assign onto Empty or Active Seats (UC-05) */
          <div className="space-y-2">
            <div className="px-2 py-1.5 rounded bg-blue-50 border border-blue-200 text-[10px] text-blue-800 leading-relaxed">
              Kéo thả hoặc chọn Công nhân/Máy rồi click vào Seat trên bản đồ để gán nguồn lực theo UC-05.
            </div>

            {filteredWorkers.map((w) => {
              const isResSelected =
                selectedResourceDrag?.kind === 'WORKER' && selectedResourceDrag.id === w.id;
              return (
                <div
                  key={w.id}
                  draggable
                  onDragStart={(e) => {
                    onSelectResourceForAssign({ kind: 'WORKER', id: w.id });
                    e.dataTransfer.setData(
                      'application/x-sevago-dispatch',
                      JSON.stringify({ kind: 'WORKER', resourceId: w.id })
                    );
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onClick={() =>
                    onSelectResourceForAssign(
                      isResSelected ? null : { kind: 'WORKER', id: w.id }
                    )
                  }
                  className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all select-none ${
                    isResSelected
                      ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <WorkerAvatar worker={w} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-900">
                        {w.code}
                      </span>
                      <span
                        className={`text-[9px] font-medium px-1.5 py-px rounded ${
                          w.assignedSeatId
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {w.assignedSeatId ? 'Đã có Seat' : 'Chưa gán'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-700 truncate">{w.fullName}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {w.skillLevel} · {w.status}
                    </div>
                  </div>
                  <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                </div>
              );
            })}

            {filteredMachines.map((m) => {
              const isResSelected =
                selectedResourceDrag?.kind === 'MACHINE' && selectedResourceDrag.id === m.id;
              return (
                <div
                  key={m.id}
                  draggable
                  onDragStart={(e) => {
                    onSelectResourceForAssign({ kind: 'MACHINE', id: m.id });
                    e.dataTransfer.setData(
                      'application/x-sevago-dispatch',
                      JSON.stringify({ kind: 'MACHINE', resourceId: m.id })
                    );
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onClick={() =>
                    onSelectResourceForAssign(
                      isResSelected ? null : { kind: 'MACHINE', id: m.id }
                    )
                  }
                  className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all select-none ${
                    isResSelected
                      ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="w-7 h-7 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                    <MachineIllustration2D machine={m} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-900">
                        {m.assetCode}
                      </span>
                      <span
                        className={`text-[9px] font-medium px-1.5 py-px rounded ${
                          m.assignedSeatId
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {m.assignedSeatId ? 'Đang gán 1:1' : 'Chưa gán Seat'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-700 truncate">{m.name}</div>
                    <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                      <Cpu className="w-2.5 h-2.5" />
                      <span>{m.machineGroup}</span>
                    </div>
                  </div>
                  <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Business Protection Notice */}
      <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-500 leading-snug shrink-0">
        Tách biệt <strong className="text-slate-700">Gán Seat (UC-05)</strong> và{' '}
        <strong className="text-slate-700">Giao Bag SX (Demo)</strong>. Kiểm tra execution mode & custody theo MES.
      </div>
    </aside>
  );
};
