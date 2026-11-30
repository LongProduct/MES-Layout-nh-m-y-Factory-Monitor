import React, { useMemo, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import {
  Machine,
  ProductionLine,
  ResourceTabKey,
  Seat,
  Workcenter,
  Worker,
} from '../types/mes';
import { formatIdleDuration, normalizeVietnamese } from '../utils/vietnameseSearch';

interface ResourcePanelProps {
  lines: ProductionLine[];
  workcenters: Workcenter[];
  seats: Seat[];
  workers: Worker[];
  machines: Machine[];
  isEmptyScenario: boolean;
  onLocateSeat: (seatId: string) => void;
  onClose: () => void;
}

const RESOURCE_TABS: { key: ResourceTabKey; label: string }[] = [
  { key: 'IDLE_WORKERS', label: 'Công nhân rảnh (UC-07)' },
  { key: 'IDLE_MACHINES', label: 'Máy rảnh (UC-08)' },
  { key: 'UNASSIGNED_MACHINES', label: 'Máy chưa gán Seat (US-10)' },
  { key: 'UNASSIGNED_WORKERS', label: 'Công nhân chưa gán Seat (US-11)' },
  { key: 'ALL_WORKERS', label: 'Tất cả công nhân (UC-12)' },
];

export const ResourcePanel: React.FC<ResourcePanelProps> = ({
  lines,
  workcenters,
  seats,
  workers,
  machines,
  isEmptyScenario,
  onLocateSeat,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ResourceTabKey>('IDLE_WORKERS');
  const [lineFilter, setLineFilter] = useState<string>('ALL'); // ALL | NO_LINE | lineId
  const [wcFilter, setWcFilter] = useState<string>('ALL');
  const [searchText, setSearchText] = useState('');

  const wcMap = useMemo(() => new Map(workcenters.map((w) => [w.id, w])), [workcenters]);
  const seatMap = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);

  const effectiveWorkers = isEmptyScenario ? [] : workers;
  const effectiveMachines = isEmptyScenario ? [] : machines;

  const q = normalizeVietnamese(searchText);

  const matchesLineAndWc = (itemLineId: string | null, itemWcId: string | null) => {
    if (lineFilter === 'NO_LINE') {
      if (itemLineId !== null) return false;
    } else if (lineFilter !== 'ALL') {
      if (itemLineId !== lineFilter) return false;
    }

    if (wcFilter !== 'ALL' && itemWcId !== wcFilter) {
      return false;
    }
    return true;
  };

  // 1. UC-07: Idle Workers (AVAILABLE, sorted descending by idleMinutes)
  const idleWorkers = useMemo(() => {
    return effectiveWorkers
      .filter((w) => w.status === 'AVAILABLE' && !w.isAbsentToday)
      .filter((w) => matchesLineAndWc(w.assignedLineId, w.assignedWcId))
      .filter((w) =>
        q
          ? normalizeVietnamese(w.code).includes(q) ||
            normalizeVietnamese(w.fullName).includes(q)
          : true
      )
      .sort((a, b) => (b.idleMinutes ?? 0) - (a.idleMinutes ?? 0));
  }, [effectiveWorkers, lineFilter, wcFilter, q]);

  // 2. UC-08: Idle Machines (AVAILABLE)
  const idleMachines = useMemo(() => {
    return effectiveMachines
      .filter((m) => m.runtimeStatus === 'AVAILABLE')
      .filter((m) => {
        const seat = m.assignedSeatId ? seatMap.get(m.assignedSeatId) : undefined;
        const wc = seat ? wcMap.get(seat.wcId) : undefined;
        const mLineId = wc?.parentType === 'LINE' ? wc.parentId : null;
        const mWcId = wc?.id ?? m.eligibleWcIds[0] ?? null;
        return matchesLineAndWc(mLineId, mWcId);
      })
      .filter((m) =>
        q
          ? normalizeVietnamese(m.assetCode).includes(q) ||
            normalizeVietnamese(m.name).includes(q)
          : true
      );
  }, [effectiveMachines, seatMap, wcMap, lineFilter, wcFilter, q]);

  // 3. US-10: Unassigned Machines (assignedSeatId === null)
  const unassignedMachines = useMemo(() => {
    return effectiveMachines
      .filter((m) => m.assignedSeatId === null)
      .filter((m) => {
        const firstWc = m.eligibleWcIds[0] ? wcMap.get(m.eligibleWcIds[0]) : undefined;
        const mLineId = firstWc?.parentType === 'LINE' ? firstWc.parentId : null;
        return matchesLineAndWc(mLineId, firstWc?.id ?? null);
      })
      .filter((m) =>
        q
          ? normalizeVietnamese(m.assetCode).includes(q) ||
            normalizeVietnamese(m.name).includes(q)
          : true
      );
  }, [effectiveMachines, wcMap, lineFilter, wcFilter, q]);

  // 4. US-11: Unassigned Workers (assignedSeatId === null)
  const unassignedWorkers = useMemo(() => {
    return effectiveWorkers
      .filter((w) => w.assignedSeatId === null)
      .filter((w) => matchesLineAndWc(w.assignedLineId, w.assignedWcId))
      .filter((w) =>
        q
          ? normalizeVietnamese(w.code).includes(q) ||
            normalizeVietnamese(w.fullName).includes(q)
          : true
      );
  }, [effectiveWorkers, lineFilter, wcFilter, q]);

  // 5. UC-12: All Workers (sorted by worker code)
  const allWorkersList = useMemo(() => {
    return effectiveWorkers
      .filter((w) => matchesLineAndWc(w.assignedLineId, w.assignedWcId))
      .filter((w) =>
        q
          ? normalizeVietnamese(w.code).includes(q) ||
            normalizeVietnamese(w.fullName).includes(q)
          : true
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [effectiveWorkers, lineFilter, wcFilter, q]);

  const counts: Record<ResourceTabKey, number> = {
    IDLE_WORKERS: idleWorkers.length,
    IDLE_MACHINES: idleMachines.length,
    UNASSIGNED_MACHINES: unassignedMachines.length,
    UNASSIGNED_WORKERS: unassignedWorkers.length,
    ALL_WORKERS: allWorkersList.length,
  };

  return (
    <section
      aria-label="Danh sách nguồn lực"
      className="h-64 bg-white border-t border-slate-200 flex flex-col shrink-0 z-20"
    >
      {/* Resource Panel Header & Tabs */}
      <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {RESOURCE_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono-tabular text-[11px] ${
                    active ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Shared Resource Filters */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm mã / tên..."
              className="h-7 w-40 pl-7 pr-2 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            aria-label="Lọc Line nguồn lực"
            value={lineFilter}
            onChange={(e) => {
              setLineFilter(e.target.value);
              setWcFilter('ALL');
            }}
            className="h-7 px-2 text-xs bg-white border border-slate-200 rounded text-slate-700"
          >
            <option value="ALL">Line: Tất cả</option>
            <option value="NO_LINE">Ngoài Line</option>
            {lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc Workcenter nguồn lực"
            value={wcFilter}
            onChange={(e) => setWcFilter(e.target.value)}
            className="h-7 px-2 text-xs bg-white border border-slate-200 rounded text-slate-700 max-w-[160px]"
          >
            <option value="ALL">WC: Tất cả</option>
            {workcenters.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng panel nguồn lực"
            title="Thu gọn Resource Panel"
            className="p-1 rounded hover:bg-slate-200 text-slate-500"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Table Body */}
      <div className="flex-1 overflow-auto mes-scroll">
        {/* TAB 1: IDLE WORKERS (UC-07) */}
        {activeTab === 'IDLE_WORKERS' && (
          idleWorkers.length === 0 ? (
            <EmptyResourceState message="Không có công nhân rảnh phù hợp trong phạm vi đang lọc." />
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Mã NV</th>
                  <th className="py-2 px-4 font-medium">Họ tên</th>
                  <th className="py-2 px-4 font-medium">Workcenter</th>
                  <th className="py-2 px-4 font-medium">Seat</th>
                  <th className="py-2 px-4 font-medium">Trạng thái Seat</th>
                  <th className="py-2 px-4 font-medium text-right">Bắt đầu rảnh</th>
                  <th className="py-2 px-4 font-medium text-right">Thời gian rảnh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {idleWorkers.map((w) => {
                  const wc = w.assignedWcId ? wcMap.get(w.assignedWcId) : undefined;
                  const seat = w.assignedSeatId ? seatMap.get(w.assignedSeatId) : undefined;
                  return (
                    <tr
                      key={w.id}
                      onClick={() => seat && onLocateSeat(seat.id)}
                      className={`hover:bg-slate-50 ${seat ? 'cursor-pointer' : ''}`}
                    >
                      <td className="py-2 px-4 font-mono-tabular font-medium text-slate-900">{w.code}</td>
                      <td className="py-2 px-4 text-slate-800">{w.fullName}</td>
                      <td className="py-2 px-4 font-mono-tabular text-slate-600">{wc?.code ?? '—'}</td>
                      <td className="py-2 px-4 font-mono-tabular text-blue-700">{seat?.code ?? '—'}</td>
                      <td className="py-2 px-4 text-slate-600">{seat ? 'Có Seat' : 'Chưa có Seat'}</td>
                      <td className="py-2 px-4 text-right font-mono-tabular text-slate-600">{w.idleSince ?? '—'}</td>
                      <td className="py-2 px-4 text-right font-mono-tabular font-medium text-slate-900">
                        {formatIdleDuration(w.idleMinutes)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        )}

        {/* TAB 2: IDLE MACHINES (UC-08) */}
        {activeTab === 'IDLE_MACHINES' && (
          idleMachines.length === 0 ? (
            <EmptyResourceState message="Không có máy rảnh phù hợp trong phạm vi đang lọc." />
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Mã máy</th>
                  <th className="py-2 px-4 font-medium">Tên máy</th>
                  <th className="py-2 px-4 font-medium">Seat</th>
                  <th className="py-2 px-4 font-medium">Workcenter</th>
                  <th className="py-2 px-4 font-medium text-right">Bắt đầu rảnh</th>
                  <th className="py-2 px-4 font-medium text-right">Thời gian rảnh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {idleMachines.map((m) => {
                  const seat = m.assignedSeatId ? seatMap.get(m.assignedSeatId) : undefined;
                  const wc = seat ? wcMap.get(seat.wcId) : m.eligibleWcIds[0] ? wcMap.get(m.eligibleWcIds[0]) : undefined;
                  return (
                    <tr
                      key={m.id}
                      onClick={() => seat && onLocateSeat(seat.id)}
                      className={`hover:bg-slate-50 ${seat ? 'cursor-pointer' : ''}`}
                    >
                      <td className="py-2 px-4 font-mono-tabular font-medium text-slate-900">{m.assetCode}</td>
                      <td className="py-2 px-4 text-slate-800">{m.name}</td>
                      <td className="py-2 px-4 font-mono-tabular text-blue-700">{seat?.code ?? 'Chưa gán'}</td>
                      <td className="py-2 px-4 font-mono-tabular text-slate-600">{wc?.code ?? '—'}</td>
                      <td className="py-2 px-4 text-right font-mono-tabular text-slate-600">{m.idleSince ?? '—'}</td>
                      <td className="py-2 px-4 text-right font-mono-tabular font-medium text-slate-900">
                        {formatIdleDuration(m.idleMinutes)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        )}

        {/* TAB 3: UNASSIGNED MACHINES (US-10) */}
        {activeTab === 'UNASSIGNED_MACHINES' && (
          unassignedMachines.length === 0 ? (
            <EmptyResourceState message="Tất cả máy trong phạm vi đã được gán Seat." />
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Mã máy</th>
                  <th className="py-2 px-4 font-medium">Tên máy</th>
                  <th className="py-2 px-4 font-medium">Nhóm máy</th>
                  <th className="py-2 px-4 font-medium">WC khả dụng</th>
                  <th className="py-2 px-4 font-medium text-right">Trạng thái tài sản</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unassignedMachines.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-2 px-4 font-mono-tabular font-medium text-slate-900">{m.assetCode}</td>
                    <td className="py-2 px-4 text-slate-800">{m.name}</td>
                    <td className="py-2 px-4 text-slate-600">{m.machineGroup}</td>
                    <td className="py-2 px-4 font-mono-tabular text-slate-600">
                      {m.eligibleWcIds.map((id) => wcMap.get(id)?.code ?? id).join(', ')}
                    </td>
                    <td className="py-2 px-4 text-right font-mono-tabular text-slate-700">{m.assetStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}

        {/* TAB 4: UNASSIGNED WORKERS (US-11) */}
        {activeTab === 'UNASSIGNED_WORKERS' && (
          unassignedWorkers.length === 0 ? (
            <EmptyResourceState message="Không có công nhân nào chưa gán Seat." />
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Mã NV</th>
                  <th className="py-2 px-4 font-medium">Họ tên</th>
                  <th className="py-2 px-4 font-medium">Đơn vị (Org Unit)</th>
                  <th className="py-2 px-4 font-medium">Chức danh</th>
                  <th className="py-2 px-4 font-medium text-right">Bậc nghề</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unassignedWorkers.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50">
                    <td className="py-2 px-4 font-mono-tabular font-medium text-slate-900">{w.code}</td>
                    <td className="py-2 px-4 text-slate-800">{w.fullName}</td>
                    <td className="py-2 px-4 text-slate-600">{w.orgUnit}</td>
                    <td className="py-2 px-4 text-slate-600">{w.jobTitle}</td>
                    <td className="py-2 px-4 text-right font-mono-tabular text-slate-700">{w.skillLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}

        {/* TAB 5: ALL WORKERS (UC-12) */}
        {activeTab === 'ALL_WORKERS' && (
          allWorkersList.length === 0 ? (
            <EmptyResourceState message="Không có công nhân nào trong phạm vi đang chọn." />
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Mã NV</th>
                  <th className="py-2 px-4 font-medium">Họ tên</th>
                  <th className="py-2 px-4 font-medium">Workcenter</th>
                  <th className="py-2 px-4 font-medium">Mã Seat</th>
                  <th className="py-2 px-4 font-medium">Bậc nghề (HRM)</th>
                  <th className="py-2 px-4 font-medium text-right">Số Bag đang giữ</th>
                  <th className="py-2 px-4 font-medium text-right">Vắng mặt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allWorkersList.map((w) => {
                  const wc = w.assignedWcId ? wcMap.get(w.assignedWcId) : undefined;
                  const seat = w.assignedSeatId ? seatMap.get(w.assignedSeatId) : undefined;
                  return (
                    <tr
                      key={w.id}
                      onClick={() => seat && onLocateSeat(seat.id)}
                      className={`hover:bg-slate-50 ${seat ? 'cursor-pointer' : ''}`}
                    >
                      <td className="py-2 px-4 font-mono-tabular font-medium text-slate-900">{w.code}</td>
                      <td className="py-2 px-4 text-slate-800">{w.fullName}</td>
                      <td className="py-2 px-4 font-mono-tabular text-slate-600">{wc?.code ?? '—'}</td>
                      <td className="py-2 px-4 font-mono-tabular text-blue-700">{seat?.code ?? '—'}</td>
                      <td className="py-2 px-4 font-mono-tabular text-slate-700">{w.skillLevel}</td>
                      <td className="py-2 px-4 text-right font-mono-tabular text-slate-900">
                        {w.holdingBagCount}
                      </td>
                      <td className="py-2 px-4 text-right text-slate-600">
                        {w.isAbsentToday ? (
                          <span className="text-orange-700 font-medium">Vắng mặt</span>
                        ) : (
                          'Có mặt'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        )}
      </div>
    </section>
  );
};

const EmptyResourceState: React.FC<{ message: string }> = ({ message }) => (
  <div className="h-full flex items-center justify-center p-6 text-xs text-slate-500">
    {message}
  </div>
);
