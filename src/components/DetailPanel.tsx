import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Boxes,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  History,
  Info,
  Layers,
  User,
  X,
} from 'lucide-react';
import {
  BagItem,
  Building,
  Floor,
  Machine,
  ProductionLine,
  ProductionUnit,
  Seat,
  Site,
  Workcenter,
  Worker,
} from '../types/mes';
import {
  formatElapsed,
  getSeatStatusVisual,
  getStatusVisualByCode,
} from '../utils/vietnameseSearch';

interface DetailPanelProps {
  site: Site | undefined;
  building?: Building | undefined;
  floor?: Floor | undefined;
  unit: ProductionUnit | undefined;
  line: ProductionLine | undefined;
  workcenter: Workcenter | undefined;
  seat: Seat | null;
  worker: Worker | undefined;
  machine: Machine | undefined;
  allSeatsInScope: Seat[];
  motionEnabled: boolean;
  onClose: () => void;
}

export const DetailPanel: React.FC<DetailPanelProps> = ({
  site,
  building,
  floor,
  unit,
  line,
  workcenter,
  seat,
  worker,
  machine,
  allSeatsInScope,
  motionEnabled,
  onClose,
}) => {
  const [expandedBags, setExpandedBags] = useState<Record<string, boolean>>({});
  const [inspectedBag, setInspectedBag] = useState<BagItem | null>(null);
  const [bagFilterText, setBagFilterText] = useState('');

  if (!seat && !workcenter && !line) {
    return null;
  }

  const toggleBagExpand = (bagId: string) => {
    setExpandedBags((prev) => ({ ...prev, [bagId]: !prev[bagId] }));
  };

  // Non-seat summary view when user clicks a Line or Workcenter
  if (!seat) {
    const targetSeats = workcenter
      ? allSeatsInScope.filter((s) => s.wcId === workcenter.id)
      : line
      ? allSeatsInScope
      : [];
    const activeBagCount = targetSeats.reduce((sum, s) => sum + s.bags.length, 0);

    return (
      <aside
        aria-label="Chi tiết khu vực"
        className="w-88 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500">
              {workcenter ? 'Thông tin Workcenter' : 'Thông tin Dây chuyền'}
            </div>
            <h2 className="text-sm font-display font-semibold text-slate-900 truncate">
              {workcenter ? workcenter.name : line?.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng panel chi tiết"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 mes-scroll text-xs">
          <section className="space-y-2">
            <h3 className="font-semibold text-slate-900">Thông số cấu trúc</h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs">
              <dt className="text-slate-500">Mã định danh</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 text-right">
                {workcenter ? workcenter.code : line?.code}
              </dd>
              {(building || floor) && (
                <>
                  <dt className="text-slate-500">Vị trí vật lý</dt>
                  <dd className="text-slate-900 text-right truncate">
                    {building ? `${building.code} · ` : ''}
                    {floor?.shortLabel ?? ''}
                  </dd>
                </>
              )}
              <dt className="text-slate-500">Trạng thái</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 text-right">
                {workcenter ? workcenter.configStatus : line?.configStatus}
              </dd>
              {workcenter && (
                <>
                  <dt className="text-slate-500">Trực thuộc</dt>
                  <dd className="text-slate-900 text-right">
                    {workcenter.parentType === 'UNIT'
                      ? 'Unit (Ngoài Line)'
                      : line?.code ?? 'Line'}
                  </dd>
                  <dt className="text-slate-500">Chế độ thực thi</dt>
                  <dd className="font-mono-tabular text-slate-900 text-right">
                    {workcenter.executionMode}
                  </dd>
                </>
              )}
              <dt className="text-slate-500">Số Seat</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 text-right">
                {targetSeats.length}
              </dd>
              <dt className="text-slate-500">Bag hiện có</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 text-right">
                {activeBagCount}
              </dd>
            </dl>
          </section>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
            Chọn trực tiếp một Seat trên mặt bằng hoặc trong Layout Explorer để xem danh sách Bag mẹ/con, công nhân, máy và lịch sử Master Data theo UC-09.
          </div>
        </div>
      </aside>
    );
  }

  const { visual, hasMixedUnverifiedRule } = getSeatStatusVisual(seat.bags);

  return (
    <>
      <aside
        aria-label="Chi tiết Seat"
        className="w-96 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-start justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: visual.dotColor }}
              />
              <span className="font-mono-tabular text-xs font-semibold text-slate-900">
                {seat.code}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-[11px] font-medium" style={{ color: visual.textColor }}>
                {visual.label}
              </span>
            </div>
            <h2 className="text-sm font-display font-semibold text-slate-900 truncate mt-1">
              {seat.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết Seat"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable UC-09 Sections */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 mes-scroll text-xs">
          {/* Unverified multi-bag or status warning note (Section 10 compliance) */}
          {hasMixedUnverifiedRule && (
            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 flex items-start gap-2 text-[11px] text-slate-600">
              <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
              <span>
                Đang hiển thị màu trung tính (fallback) do trạng thái chưa xác minh màu trong tài liệu hoặc Seat chứa nhiều Bag khác trạng thái.
              </span>
            </div>
          )}

          {/* 1. Thông tin chung */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <h3>Thông tin chung</h3>
            </div>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Khu vực (Site)</dt>
              <dd className="text-slate-900 text-right truncate">{site?.name ?? '—'}</dd>

              {(building || floor) && (
                <>
                  <dt className="text-slate-500">Tòa nhà / Tầng</dt>
                  <dd className="text-slate-900 text-right truncate">
                    {building ? `${building.code}` : '—'}
                    {floor ? ` · ${floor.shortLabel} (${floor.code})` : ''}
                  </dd>
                </>
              )}

              <dt className="text-slate-500">Phân xưởng (Unit)</dt>
              <dd className="text-slate-900 text-right truncate">{unit?.name ?? '—'}</dd>

              <dt className="text-slate-500">Dây chuyền (Line)</dt>
              <dd className="text-slate-900 text-right truncate">
                {workcenter?.parentType === 'UNIT'
                  ? 'Ngoài Line (Trực thuộc Unit)'
                  : line?.name ?? '—'}
              </dd>

              <dt className="text-slate-500">Workcenter</dt>
              <dd className="font-mono-tabular text-slate-900 text-right truncate">
                {workcenter?.code} · {workcenter?.name}
              </dd>

              <dt className="text-slate-500">Trạng thái cấu hình</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 text-right">
                {seat.configStatus}
              </dd>

              <dt className="text-slate-500">Chế độ thực thi</dt>
              <dd className="font-mono-tabular font-medium text-slate-900 text-right">
                {seat.executionMode}
              </dd>
            </dl>
            {seat.description && (
              <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
                {seat.description}
              </p>
            )}
          </section>

          <div className="border-t border-slate-100" />

          {/* 2. Bag mẹ / Bag con (UC-09) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Boxes className="w-3.5 h-3.5 text-slate-500" />
                <h3>Bag tại Seat ({seat.bags.length})</h3>
              </div>
              {seat.bags.length > 0 && (
                <span className="text-[11px] text-slate-400">Double-click xem chi tiết</span>
              )}
            </div>

            {seat.bags.length > 5 && (
              <input
                type="text"
                value={bagFilterText}
                onChange={(e) => setBagFilterText(e.target.value)}
                placeholder="Lọc mã Bag, MO hoặc tên sản phẩm..."
                className="w-full h-7 px-2.5 text-[11px] bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-blue-500"
              />
            )}

            {seat.bags.length === 0 ? (
              <div className="p-3 rounded-md bg-slate-50 border border-slate-200/80 text-center text-[11px] text-slate-500">
                Hiện không có Bag nào tại Seat này.
              </div>
            ) : (
              <div className="space-y-2.5">
                {seat.bags
                  .filter((bag) => {
                    const q = bagFilterText.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      bag.code.toLowerCase().includes(q) ||
                      bag.moCode.toLowerCase().includes(q) ||
                      bag.productName.toLowerCase().includes(q) ||
                      bag.status.toLowerCase().includes(q)
                    );
                  })
                  .map((bag) => {
                  const bagVisual = getStatusVisualByCode(bag.status);
                  const hasChildren = bag.childBags.length > 0;
                  const isExpanded = Boolean(expandedBags[bag.id]);

                  return (
                    <div
                      key={bag.id}
                      onDoubleClick={() => setInspectedBag(bag)}
                      className="rounded-md border border-slate-200 bg-slate-50/50 p-2.5 space-y-2 hover:border-slate-300 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-1.5 min-w-0">
                          {/* UC-09: Hide expand/collapse button if no child bags */}
                          {hasChildren ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBagExpand(bag.id);
                              }}
                              aria-label={isExpanded ? 'Thu gọn Bag con' : 'Mở rộng Bag con'}
                              className="p-0.5 rounded hover:bg-slate-200/70 text-slate-600 mt-0.5 shrink-0"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="w-4 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: bagVisual.dotColor }}
                              />
                              <span className="font-mono-tabular font-semibold text-slate-900">
                                {bag.code}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-700 font-medium mt-0.5">
                              {bag.productName}
                            </div>
                          </div>
                        </div>

                        <span
                          className="font-mono-tabular text-[11px] font-semibold shrink-0"
                          style={{ color: bagVisual.textColor }}
                        >
                          {bagVisual.shortLabel}
                        </span>
                      </div>

                      <div className="pl-5 grid grid-cols-2 gap-y-1 gap-x-2 text-[11px] text-slate-600">
                        <div>
                          Lệnh SX: <span className="font-mono-tabular text-slate-800">{bag.moCode}</span>
                        </div>
                        <div className="text-right font-mono-tabular">
                          SL: <strong className="text-slate-900">{bag.quantity}</strong>/{bag.targetQty}
                        </div>
                        <div>
                          Nhóm: <span className="text-slate-800">{bag.group}</span>
                        </div>
                        <div className="text-right">
                          Loại: <span className="font-mono-tabular text-slate-800">{bag.type}</span>
                        </div>
                      </div>

                      {/* Runtime timers per UC-09 */}
                      <div className="pl-5 pt-1.5 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-mono-tabular text-slate-600">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          ON/SETUP {formatElapsed(bag.onSetupSeconds)}
                        </span>
                        <span>PAUSE {formatElapsed(bag.pauseSeconds)}</span>
                        <span>PEND {formatElapsed(bag.pendingSeconds)}</span>
                      </div>

                      {/* Child Bags (UC-09) */}
                      {hasChildren && isExpanded && (
                        <div className="ml-5 pt-2 border-t border-slate-200/70 space-y-1.5">
                          <div className="text-[10px] font-medium text-slate-500">
                            Bag con ({bag.childBags.length})
                          </div>
                          {bag.childBags.map((child) => {
                            const cVisual = getStatusVisualByCode(child.status);
                            return (
                              <div
                                key={child.id}
                                className="p-2 rounded bg-white border border-slate-200/80 flex items-center justify-between gap-2 text-[11px]"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className="w-1.5 h-1.5 rounded-full shrink-0"
                                      style={{ backgroundColor: cVisual.dotColor }}
                                    />
                                    <span className="font-mono-tabular font-medium text-slate-900">
                                      {child.code}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                                    {child.productName}
                                  </div>
                                </div>
                                <div className="text-right font-mono-tabular shrink-0">
                                  <div className="font-semibold" style={{ color: cVisual.textColor }}>
                                    {cVisual.shortLabel}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {child.quantity}/{child.targetQty}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="border-t border-slate-100" />

          {/* 3. Worker Info */}
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <User className="w-3.5 h-3.5 text-slate-500" />
              <h3>
                {seat.executionMode === 'HUMAN_MACHINE'
                  ? 'Công nhân vận hành (Overlay)'
                  : 'Công nhân phụ trách'}
              </h3>
            </div>
            <AnimatePresence mode="wait">
              {worker ? (
                <motion.dl
                  key={`w-${worker.id}`}
                  initial={motionEnabled ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  exit={motionEnabled ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: motionEnabled ? 0.2 : 0 }}
                  className="grid grid-cols-2 gap-y-1.5 gap-x-3"
                >
                  <dt className="text-slate-500">Họ và tên</dt>
                  <dd className="font-medium text-slate-900 text-right">{worker.fullName}</dd>
                  <dt className="text-slate-500">Mã nhân viên</dt>
                  <dd className="font-mono-tabular text-slate-900 text-right">{worker.code}</dd>
                  <dt className="text-slate-500">Trạng thái</dt>
                  <dd className="font-mono-tabular text-slate-900 text-right">{worker.status}</dd>
                  <dt className="text-slate-500">Đơn vị</dt>
                  <dd className="text-slate-900 text-right">{worker.orgUnit}</dd>
                  <dt className="text-slate-500">Chức danh</dt>
                  <dd className="text-slate-900 text-right truncate">{worker.jobTitle}</dd>
                </motion.dl>
              ) : (
                <motion.div
                  key="w-empty"
                  initial={motionEnabled ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  exit={motionEnabled ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: motionEnabled ? 0.2 : 0 }}
                  className="p-2.5 rounded bg-slate-50 border border-slate-200/70 text-[11px] text-slate-500"
                >
                  {seat.executionMode === 'HUMAN_MACHINE'
                    ? 'Chưa có công nhân thực thi trên máy tại thời điểm hiện tại.'
                    : 'Seat chưa được gán công nhân.'}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 4. Machine Info (HUMAN_MACHINE) */}
          {seat.executionMode === 'HUMAN_MACHINE' && (
            <>
              <div className="border-t border-slate-100" />
              <section className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Cpu className="w-3.5 h-3.5 text-slate-500" />
                  <h3>Thông tin Máy</h3>
                </div>
                {machine ? (
                  <dl className="grid grid-cols-2 gap-y-1.5 gap-x-3">
                    <dt className="text-slate-500">Tên máy</dt>
                    <dd className="font-medium text-slate-900 text-right">{machine.name}</dd>
                    <dt className="text-slate-500">Mã tài sản</dt>
                    <dd className="font-mono-tabular text-slate-900 text-right">
                      {machine.assetCode}
                    </dd>
                    <dt className="text-slate-500">Trạng thái thực thi</dt>
                    <dd className="font-mono-tabular text-slate-900 text-right">
                      {machine.runtimeStatus}
                    </dd>
                    <dt className="text-slate-500">Nhóm máy</dt>
                    <dd className="text-slate-900 text-right">{machine.machineGroup}</dd>
                    <dt className="text-slate-500">Chế độ</dt>
                    <dd className="font-mono-tabular text-slate-900 text-right">{machine.mode}</dd>
                    <dt className="text-slate-500">Trạng thái tài sản</dt>
                    <dd className="font-mono-tabular text-slate-900 text-right">
                      {machine.assetStatus}
                    </dd>
                    <dt className="text-slate-500">Số giờ/ngày</dt>
                    <dd className="font-mono-tabular text-slate-900 text-right">
                      {machine.hoursPerDay.toFixed(1)}h
                    </dd>
                  </dl>
                ) : (
                  <div className="p-2.5 rounded bg-slate-50 border border-slate-200/70 text-[11px] text-slate-500">
                    Seat chưa được gán máy thiết bị.
                  </div>
                )}
              </section>
            </>
          )}

          <div className="border-t border-slate-100" />

          {/* 5. Lịch sử Master Data (No production history per UC-09) */}
          <section className="space-y-2 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <History className="w-3.5 h-3.5 text-slate-500" />
              <h3>Lịch sử Master Data</h3>
            </div>
            <dl className="grid grid-cols-2 gap-y-1.5 gap-x-3 text-[11px]">
              <dt className="text-slate-500">Ngày tạo</dt>
              <dd className="font-mono-tabular text-slate-700 text-right">{seat.audit.createdAt}</dd>
              <dt className="text-slate-500">Người tạo</dt>
              <dd className="text-slate-700 text-right truncate">{seat.audit.createdBy}</dd>
              <dt className="text-slate-500">Sửa gần nhất</dt>
              <dd className="font-mono-tabular text-slate-700 text-right">{seat.audit.updatedAt}</dd>
              <dt className="text-slate-500">Người sửa gần nhất</dt>
              <dd className="text-slate-700 text-right truncate">{seat.audit.updatedBy}</dd>
            </dl>
          </section>
        </div>

        {/* Phase 1 Read-Only Footer */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between shrink-0">
          <span>Chế độ chỉ xem (Phase 1)</span>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-700 hover:text-slate-900 font-medium"
          >
            Đóng
          </button>
        </div>
      </aside>

      {/* Bag Detail Modal on Double-Click (UC-09) */}
      {inspectedBag && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết Bag ${inspectedBag.code}`}
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setInspectedBag(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-5 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-500">Chi tiết Bag (Chế độ xem nhanh)</div>
                <h3 className="text-base font-display font-semibold text-slate-900 font-mono-tabular">
                  {inspectedBag.code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedBag(null)}
                aria-label="Đóng hộp thoại chi tiết Bag"
                className="p-1 rounded hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs">
              <dt className="text-slate-500">Sản phẩm</dt>
              <dd className="font-medium text-slate-900 text-right">{inspectedBag.productName}</dd>
              <dt className="text-slate-500">Lệnh sản xuất</dt>
              <dd className="font-mono-tabular text-slate-900 text-right">{inspectedBag.moCode}</dd>
              <dt className="text-slate-500">Nhóm / Loại</dt>
              <dd className="text-slate-900 text-right">
                {inspectedBag.group} · {inspectedBag.type}
              </dd>
              <dt className="text-slate-500">Trạng thái thực thi</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900 text-right">
                {inspectedBag.status}
              </dd>
              <dt className="text-slate-500">Số lượng / Mục tiêu</dt>
              <dd className="font-mono-tabular text-slate-900 text-right">
                {inspectedBag.quantity} / {inspectedBag.targetQty}
              </dd>
              <dt className="text-slate-500">Người bắt đầu</dt>
              <dd className="text-slate-900 text-right">{inspectedBag.startedBy ?? '—'}</dd>
            </dl>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectedBag(null)}
                className="px-4 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
