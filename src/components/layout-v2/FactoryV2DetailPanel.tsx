import React, { useState } from 'react';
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
} from '../../types/mes';
import {
  formatElapsed,
  getSeatStatusVisual,
  getStatusVisualByCode,
} from '../../utils/vietnameseSearch';
import { MachineIllustration2D, WorkerAvatar } from '../ResourceVisuals';

type DetailTab = 'BAG' | 'RESOURCE' | 'INFO';

interface FactoryV2DetailPanelProps {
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
  onClose: () => void;
}

export const FactoryV2DetailPanel: React.FC<FactoryV2DetailPanelProps> = ({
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
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('BAG');
  const [expandedBags, setExpandedBags] = useState<Record<string, boolean>>({});
  const [inspectedBag, setInspectedBag] = useState<BagItem | null>(null);
  const [bagFilterText, setBagFilterText] = useState('');
  const [techExpanded, setTechExpanded] = useState(false);

  if (!seat && !workcenter && !line) {
    return null;
  }

  const toggleBagExpand = (bagId: string) => {
    setExpandedBags((prev) => ({ ...prev, [bagId]: !prev[bagId] }));
  };

  // Line or Workcenter summary when no specific Seat is selected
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
              {workcenter ? 'Workcenter' : 'Dây chuyền'} ·{' '}
              <span className="font-mono-tabular">
                {workcenter ? workcenter.code : line?.code}
              </span>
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

        <div className="p-4 space-y-4 text-xs overflow-y-auto mes-scroll">
          <div className="grid grid-cols-2 gap-3 p-3 rounded-md bg-slate-50 border border-slate-200">
            <div>
              <div className="text-[11px] text-slate-500">Tổng Seat</div>
              <div className="text-base font-mono-tabular font-semibold text-slate-900">
                {targetSeats.length}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Bag hiện có</div>
              <div className="text-base font-mono-tabular font-semibold text-slate-900">
                {activeBagCount}
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
            {(building || floor) && (
              <>
                <dt className="text-slate-500">Vị trí</dt>
                <dd className="text-slate-900 text-right truncate">
                  {building ? `${building.code} · ` : ''}
                  {floor?.shortLabel ?? ''}
                </dd>
              </>
            )}
            <dt className="text-slate-500">Cấu hình</dt>
            <dd className="font-mono-tabular text-slate-900 text-right">
              {workcenter ? workcenter.configStatus : line?.configStatus}
            </dd>
            {workcenter && (
              <>
                <dt className="text-slate-500">Chế độ</dt>
                <dd className="font-mono-tabular text-slate-900 text-right">
                  {workcenter.executionMode}
                </dd>
              </>
            )}
          </dl>

          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
            Chọn một Seat trên bản đồ để xem chi tiết Bag, công nhân/máy và thông số kỹ thuật.
          </p>
        </div>
      </aside>
    );
  }

  const { visual, hasMixedUnverifiedRule } = getSeatStatusVisual(seat.bags);
  const totalChildBags = seat.bags.reduce((sum, b) => sum + b.childBags.length, 0);

  const primaryTitle =
    seat.executionMode === 'HUMAN_MACHINE'
      ? machine?.name ?? 'Chưa gán máy'
      : worker?.fullName ?? 'Chưa gán công nhân';

  const primaryCode =
    seat.executionMode === 'HUMAN_MACHINE'
      ? machine
        ? worker
          ? `${machine.assetCode} · ${worker.code}`
          : machine.assetCode
        : seat.code
      : worker?.code ?? seat.code;

  return (
    <>
      <aside
        aria-label="Chi tiết Seat"
        className="w-96 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden"
      >
        {/* Priority Hero Header: Avatar/Machine + Name + Code + Status + Bag Count */}
        <div className="p-4 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {seat.executionMode === 'HUMAN_MACHINE' ? (
                <div className="relative w-11 h-11 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                  <MachineIllustration2D
                    machine={machine}
                    hintText={workcenter?.operationName}
                    isRunning={visual.shortLabel === 'ON'}
                    isSetup={visual.shortLabel === 'SETUP'}
                    className="w-7 h-7"
                  />
                  {worker && (
                    <div className="absolute -bottom-1 -right-1">
                      <WorkerAvatar worker={worker} size="xs" />
                    </div>
                  )}
                </div>
              ) : worker ? (
                <WorkerAvatar worker={worker} size="lg" />
              ) : (
                <div className="w-9 h-9 rounded-full border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {primaryCode}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    {seat.code}
                  </span>
                </div>
                <h2 className="text-sm font-display font-semibold text-slate-900 truncate mt-0.5">
                  {primaryTitle}
                </h2>
              </div>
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

          {/* Priority Status & Bag Count Strip */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-slate-50 border border-slate-200 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: visual.dotColor }}
              />
              <span className="font-semibold truncate" style={{ color: visual.textColor }}>
                {visual.label}
              </span>
            </div>
            <div className="font-mono-tabular text-slate-700 shrink-0">
              <strong className="text-slate-900">{seat.bags.length}</strong> Bag
              {totalChildBags > 0 && (
                <span className="text-slate-500"> ({totalChildBags} con)</span>
              )}
            </div>
          </div>
        </div>

        {/* 3 Clean Tabs: Bag | Nguồn lực | Thông tin */}
        <div
          role="tablist"
          aria-label="Phân nhóm chi tiết Seat"
          className="px-4 pt-2 border-b border-slate-200 flex items-center gap-4 text-xs shrink-0"
        >
          {(
            [
              { id: 'BAG', label: `Bag (${seat.bags.length})` },
              { id: 'RESOURCE', label: 'Nguồn lực' },
              { id: 'INFO', label: 'Thông tin' },
            ] as { id: DetailTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`pb-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 mes-scroll text-xs">
          {activeTab === 'BAG' && (
            <div className="space-y-3">
              {hasMixedUnverifiedRule && (
                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 flex items-start gap-2 text-[11px] text-slate-600">
                  <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    Seat chứa nhiều Bag khác trạng thái hoặc trạng thái chưa xác minh màu.
                  </span>
                </div>
              )}

              {seat.bags.length > 5 && (
                <input
                  type="text"
                  value={bagFilterText}
                  onChange={(e) => setBagFilterText(e.target.value)}
                  placeholder="Lọc mã Bag, MO hoặc sản phẩm..."
                  className="w-full h-7 px-2.5 text-[11px] bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-blue-500"
                />
              )}

              {seat.bags.length === 0 ? (
                <div className="p-4 rounded-md bg-slate-50 border border-slate-200/80 text-center text-[11px] text-slate-500">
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
                              MO: <span className="font-mono-tabular text-slate-800">{bag.moCode}</span>
                            </div>
                            <div className="text-right font-mono-tabular">
                              SL: <strong className="text-slate-900">{bag.quantity}</strong>/{bag.targetQty}
                            </div>
                          </div>

                          <div className="pl-5 pt-1.5 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-mono-tabular text-slate-600">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              ON/SET {formatElapsed(bag.onSetupSeconds)}
                            </span>
                            <span>PAUSE {formatElapsed(bag.pauseSeconds)}</span>
                            <span>PEND {formatElapsed(bag.pendingSeconds)}</span>
                          </div>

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

              {seat.bags.length > 0 && (
                <div className="text-[11px] text-slate-400 flex items-center gap-1 pt-1">
                  <Boxes className="w-3 h-3" />
                  <span>Double-click vào một Bag để xem thông tin chi tiết.</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'RESOURCE' && (
            <div className="space-y-5">
              {/* Worker section */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <h3>
                    {seat.executionMode === 'HUMAN_MACHINE'
                      ? 'Công nhân vận hành (Overlay)'
                      : 'Công nhân phụ trách'}
                  </h3>
                </div>
                {worker ? (
                  <div className="p-3 rounded-md border border-slate-200 bg-slate-50/50 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <WorkerAvatar worker={worker} size="md" />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {worker.fullName}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-slate-500">
                          {worker.code} · {worker.status}
                        </div>
                      </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-y-1.5 gap-x-3 pt-2 border-t border-slate-200/70">
                      <dt className="text-slate-500">Đơn vị</dt>
                      <dd className="text-slate-900 text-right">{worker.orgUnit}</dd>
                      <dt className="text-slate-500">Chức danh</dt>
                      <dd className="text-slate-900 text-right truncate">{worker.jobTitle}</dd>
                      <dt className="text-slate-500">Bậc nghề</dt>
                      <dd className="font-mono-tabular text-slate-900 text-right">{worker.skillLevel}</dd>
                    </dl>
                  </div>
                ) : (
                  <div className="p-3 rounded bg-slate-50 border border-slate-200/70 text-[11px] text-slate-500">
                    {seat.executionMode === 'HUMAN_MACHINE'
                      ? 'Chưa có công nhân vận hành trên máy tại thời điểm hiện tại.'
                      : 'Seat chưa được gán công nhân.'}
                  </div>
                )}
              </section>

              {/* Machine section */}
              {seat.executionMode === 'HUMAN_MACHINE' && (
                <section className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Cpu className="w-3.5 h-3.5 text-slate-500" />
                    <h3>Thiết bị máy (1:1)</h3>
                  </div>
                  {machine ? (
                    <div className="p-3 rounded-md border border-slate-200 bg-slate-50/50 space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0">
                          <MachineIllustration2D
                            machine={machine}
                            hintText={workcenter?.operationName}
                            isRunning={machine.runtimeStatus === 'RUNNING'}
                            isSetup={machine.runtimeStatus === 'SETUP'}
                            className="w-6 h-6"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{machine.name}</div>
                          <div className="text-[11px] font-mono-tabular text-slate-500">
                            {machine.assetCode} · {machine.runtimeStatus}
                          </div>
                        </div>
                      </div>
                      <dl className="grid grid-cols-2 gap-y-1.5 gap-x-3 pt-2 border-t border-slate-200/70">
                        <dt className="text-slate-500">Nhóm máy</dt>
                        <dd className="text-slate-900 text-right">{machine.machineGroup}</dd>
                        <dt className="text-slate-500">Chế độ</dt>
                        <dd className="font-mono-tabular text-slate-900 text-right">{machine.mode}</dd>
                        <dt className="text-slate-500">Tài sản</dt>
                        <dd className="font-mono-tabular text-slate-900 text-right">{machine.assetStatus}</dd>
                        <dt className="text-slate-500">Số giờ/ngày</dt>
                        <dd className="font-mono-tabular text-slate-900 text-right">
                          {machine.hoursPerDay.toFixed(1)}h
                        </dd>
                      </dl>
                    </div>
                  ) : (
                    <div className="p-3 rounded bg-slate-50 border border-slate-200/70 text-[11px] text-slate-500">
                      Seat chưa được gán máy thiết bị.
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {activeTab === 'INFO' && (
            <div className="space-y-4">
              <section className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                  <h3>Vị trí &amp; Phân cấp</h3>
                </div>
                <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
                  <dt className="text-slate-500">Site</dt>
                  <dd className="text-slate-900 text-right truncate">{site?.name ?? '—'}</dd>
                  {(building || floor) && (
                    <>
                      <dt className="text-slate-500">Tòa nhà / Tầng</dt>
                      <dd className="text-slate-900 text-right truncate">
                        {building ? `${building.code}` : '—'}
                        {floor ? ` · ${floor.shortLabel}` : ''}
                      </dd>
                    </>
                  )}
                  <dt className="text-slate-500">Phân xưởng</dt>
                  <dd className="text-slate-900 text-right truncate">{unit?.name ?? '—'}</dd>
                  <dt className="text-slate-500">Dây chuyền</dt>
                  <dd className="text-slate-900 text-right truncate">
                    {workcenter?.parentType === 'UNIT'
                      ? 'Ngoài Line (Unit)'
                      : line?.name ?? '—'}
                  </dd>
                  <dt className="text-slate-500">Workcenter</dt>
                  <dd className="font-mono-tabular text-slate-900 text-right truncate">
                    {workcenter?.code} · {workcenter?.name}
                  </dd>
                </dl>
              </section>

              {/* Collapsible Technical Metadata & Master Data Audit */}
              <section className="border border-slate-200 rounded-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => setTechExpanded((v) => !v)}
                  aria-expanded={techExpanded}
                  className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-xs font-medium text-slate-800 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-slate-500" />
                    <span>Thông tin kỹ thuật &amp; Master Data</span>
                  </span>
                  {techExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>

                {techExpanded && (
                  <div className="p-3 bg-white border-t border-slate-200 space-y-3 text-[11px]">
                    <dl className="grid grid-cols-2 gap-y-1.5 gap-x-3">
                      <dt className="text-slate-500">Trạng thái cấu hình</dt>
                      <dd className="font-mono-tabular text-slate-900 text-right">
                        {seat.configStatus}
                      </dd>
                      <dt className="text-slate-500">Chế độ thực thi</dt>
                      <dd className="font-mono-tabular text-slate-900 text-right">
                        {seat.executionMode}
                      </dd>
                      <dt className="text-slate-500">Tọa độ mặt bằng</dt>
                      <dd className="font-mono-tabular text-slate-900 text-right">
                        x:{seat.x}, y:{seat.y} (H{seat.row}/C{seat.col})
                      </dd>
                      <dt className="text-slate-500">Ngày tạo</dt>
                      <dd className="font-mono-tabular text-slate-700 text-right">
                        {seat.audit.createdAt}
                      </dd>
                      <dt className="text-slate-500">Người tạo</dt>
                      <dd className="text-slate-700 text-right truncate">{seat.audit.createdBy}</dd>
                      <dt className="text-slate-500">Sửa gần nhất</dt>
                      <dd className="font-mono-tabular text-slate-700 text-right">
                        {seat.audit.updatedAt}
                      </dd>
                      <dt className="text-slate-500">Người sửa</dt>
                      <dd className="text-slate-700 text-right truncate">{seat.audit.updatedBy}</dd>
                    </dl>
                    {seat.description && (
                      <p className="text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
                        {seat.description}
                      </p>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </aside>

      {/* Bag Detail Modal on Double-Click */}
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
                <div className="text-[11px] text-slate-500">Chi tiết Bag</div>
                <h3 className="text-base font-display font-semibold text-slate-900 font-mono-tabular">
                  {inspectedBag.code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedBag(null)}
                aria-label="Đóng hộp thoại"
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
