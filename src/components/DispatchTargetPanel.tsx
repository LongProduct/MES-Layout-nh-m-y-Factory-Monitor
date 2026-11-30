import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Layers,
  PackageCheck,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DispatchPendingBag,
  DispatchTargetEligibility,
  Machine,
  Seat,
  Workcenter,
  Worker,
} from '../types/mes';
import {
  evaluateBagDispatchTarget,
  evaluateMachineAssignment,
  evaluateWorkerAssignment,
} from '../utils/dispatchRules';
import { MachineIllustration2D, WorkerAvatar } from './ResourceVisuals';

interface DispatchTargetPanelProps {
  selectedSeat: Seat | null;
  selectedSeatWc: Workcenter | undefined;
  selectedSeatWorker: Worker | undefined;
  selectedSeatMachine: Machine | undefined;
  selectedBags: DispatchPendingBag[];
  allSeats: Seat[];
  scopedSeats: Seat[];
  workcenters: Workcenter[];
  workers: Worker[];
  machines: Machine[];
  selectedResourceFromQueue: { kind: 'WORKER' | 'MACHINE'; id: string } | null;
  onSelectTargetSeat: (seat: Seat) => void;
  onConfirmBagDispatch: (seatId: string, bagIds: string[]) => void;
  onConfirmAssignWorker: (seatId: string, workerId: string) => void;
  onConfirmAssignMachine: (seatId: string, machineId: string) => void;
  onClearTarget: () => void;
}

export const DispatchTargetPanel: React.FC<DispatchTargetPanelProps> = ({
  selectedSeat,
  selectedSeatWc,
  selectedSeatWorker,
  selectedSeatMachine,
  selectedBags,
  allSeats,
  scopedSeats,
  workcenters,
  workers,
  machines,
  selectedResourceFromQueue,
  onSelectTargetSeat,
  onConfirmBagDispatch,
  onConfirmAssignWorker,
  onConfirmAssignMachine,
  onClearTarget,
}) => {
  const [rightTab, setRightTab] = useState<'BAG_DISPATCH' | 'RESOURCE_ASSIGN'>('BAG_DISPATCH');
  const [pickedWorkerId, setPickedWorkerId] = useState<string>('');
  const [pickedMachineId, setPickedMachineId] = useState<string>('');

  const wcMap = useMemo(() => new Map(workcenters.map((w) => [w.id, w])), [workcenters]);
  const workerMap = useMemo(() => new Map(workers.map((w) => [w.id, w])), [workers]);
  const machineMap = useMemo(() => new Map(machines.map((m) => [m.id, m])), [machines]);

  // Auto-align tab when user picks a Worker/Machine from Left Panel
  React.useEffect(() => {
    if (selectedResourceFromQueue) {
      setRightTab('RESOURCE_ASSIGN');
      if (selectedResourceFromQueue.kind === 'WORKER') {
        setPickedWorkerId(selectedResourceFromQueue.id);
      } else {
        setPickedMachineId(selectedResourceFromQueue.id);
      }
    }
  }, [selectedResourceFromQueue]);

  React.useEffect(() => {
    if (selectedBags.length > 0 && !selectedResourceFromQueue) {
      setRightTab('BAG_DISPATCH');
    }
  }, [selectedBags.length, selectedResourceFromQueue]);

  // Bag dispatch eligibility check for selected Seat
  const bagEligibility: DispatchTargetEligibility | null = useMemo(() => {
    if (!selectedSeat) return null;
    return evaluateBagDispatchTarget({
      seat: selectedSeat,
      wc: selectedSeatWc,
      selectedBags,
      worker: selectedSeatWorker,
      machine: selectedSeatMachine,
      allSeats,
    });
  }, [selectedSeat, selectedSeatWc, selectedBags, selectedSeatWorker, selectedSeatMachine, allSeats]);

  // Top recommended compatible Seats in active scope for selectedBags
  const recommendedSeats = useMemo(() => {
    if (selectedBags.length === 0) return [];
    const list: Array<{ seat: Seat; wc: Workcenter; worker?: Worker; machine?: Machine }> = [];
    for (const s of scopedSeats) {
      const wc = wcMap.get(s.wcId);
      if (!wc) continue;
      const effWorkerId =
        s.executionMode === 'HUMAN_MACHINE' ? s.overlayWorkerId ?? s.workerId : s.workerId;
      const w = effWorkerId ? workerMap.get(effWorkerId) : undefined;
      const m = s.machineId ? machineMap.get(s.machineId) : undefined;
      const res = evaluateBagDispatchTarget({
        seat: s,
        wc,
        selectedBags,
        worker: w,
        machine: m,
        allSeats,
      });
      if (res.eligible) {
        list.push({ seat: s, wc, worker: w, machine: m });
      }
    }
    return list
      .sort((a, b) => a.seat.bags.length - b.seat.bags.length)
      .slice(0, 4);
  }, [selectedBags, scopedSeats, wcMap, workerMap, machineMap, allSeats]);

  // Eligible Workers & Machines for Resource Assignment (UC-05) on selected Seat
  const candidateWorkers = useMemo(() => {
    if (!selectedSeat) return [];
    return workers
      .filter((w) => !w.isAbsentToday && w.unitId === selectedSeat.unitId)
      .slice(0, 40);
  }, [selectedSeat, workers]);

  const candidateMachines = useMemo(() => {
    if (!selectedSeat || selectedSeat.executionMode !== 'HUMAN_MACHINE') return [];
    return machines
      .filter(
        (m) =>
          m.unitId === selectedSeat.unitId &&
          m.runtimeStatus !== 'MAINTENANCE' &&
          m.runtimeStatus !== 'OFFLINE'
      )
      .slice(0, 40);
  }, [selectedSeat, machines]);

  const effectiveWorkerCandidate = useMemo(() => {
    const id = pickedWorkerId || (selectedResourceFromQueue?.kind === 'WORKER' ? selectedResourceFromQueue.id : '');
    return id ? workerMap.get(id) : undefined;
  }, [pickedWorkerId, selectedResourceFromQueue, workerMap]);

  const effectiveMachineCandidate = useMemo(() => {
    const id = pickedMachineId || (selectedResourceFromQueue?.kind === 'MACHINE' ? selectedResourceFromQueue.id : '');
    return id ? machineMap.get(id) : undefined;
  }, [pickedMachineId, selectedResourceFromQueue, machineMap]);

  const workerAssignCheck = useMemo(() => {
    if (!selectedSeat || !effectiveWorkerCandidate) return null;
    return evaluateWorkerAssignment({
      seat: selectedSeat,
      wc: selectedSeatWc,
      worker: effectiveWorkerCandidate,
      allSeats,
    });
  }, [selectedSeat, selectedSeatWc, effectiveWorkerCandidate, allSeats]);

  const machineAssignCheck = useMemo(() => {
    if (!selectedSeat || !effectiveMachineCandidate) return null;
    return evaluateMachineAssignment({
      seat: selectedSeat,
      wc: selectedSeatWc,
      machine: effectiveMachineCandidate,
      allSeats,
    });
  }, [selectedSeat, selectedSeatWc, effectiveMachineCandidate, allSeats]);

  const totalSelectedQty = selectedBags.reduce((sum, b) => sum + b.quantity, 0);

  return (
    <aside
      aria-label="Thông tin nguồn lực và xác nhận điều phối"
      className="w-88 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="text-[11px] text-slate-500">Điều phối nguồn lực & Bag</div>
          <h2 className="text-sm font-display font-semibold text-slate-900 truncate">
            {selectedSeat ? `${selectedSeat.code}` : 'Chọn Seat hoặc nguồn lực nhận'}
          </h2>
        </div>
        {selectedSeat && (
          <button
            type="button"
            onClick={onClearTarget}
            aria-label="Bỏ chọn Seat đích"
            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Sub-mode tabs: Giao Bag SX (Demo) vs Gán Nguồn lực vào Seat (UC-05) */}
      <div className="px-3 py-2 border-b border-slate-200 bg-slate-50/70 shrink-0">
        <div className="grid grid-cols-2 p-0.5 bg-slate-200/70 rounded-md">
          <button
            type="button"
            onClick={() => setRightTab('BAG_DISPATCH')}
            className={`flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded transition-colors ${
              rightTab === 'BAG_DISPATCH'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5" />
            <span>Giao Bag (Demo)</span>
          </button>
          <button
            type="button"
            onClick={() => setRightTab('RESOURCE_ASSIGN')}
            className={`flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded transition-colors ${
              rightTab === 'RESOURCE_ASSIGN'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Gán Seat (UC-05)</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 mes-scroll text-xs">
        {/* Selected Target Seat Summary Card */}
        {selectedSeat ? (
          <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-900 truncate">
                  {selectedSeatWc?.operationName ?? selectedSeat.name}
                </div>
                <div className="font-mono-tabular text-[10px] text-slate-500">
                  {selectedSeatWc?.code} · {selectedSeat.executionMode}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono-tabular text-[10px] font-semibold shrink-0">
                {selectedSeat.bags.length} Bag
              </span>
            </div>

            {selectedSeat.executionMode === 'HUMAN_MACHINE' ? (
              <div className="space-y-1.5 pt-1 border-t border-slate-200/80">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0">
                    <MachineIllustration2D
                      machine={selectedSeatMachine}
                      hintText={selectedSeat.name}
                      className="w-5 h-5"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-slate-900 truncate">
                      {selectedSeatMachine
                        ? `${selectedSeatMachine.assetCode} · ${selectedSeatMachine.name}`
                        : 'Chưa gán Máy chính (1:1)'}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {selectedSeatMachine
                        ? `${selectedSeatMachine.machineGroup} · ${selectedSeatMachine.runtimeStatus}`
                        : 'Cần gán máy trước khi nhận Bag'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-1">
                  {selectedSeatWorker ? (
                    <>
                      <WorkerAvatar worker={selectedSeatWorker} size="sm" />
                      <span className="text-[11px] text-slate-700 truncate">
                        Overlay: <strong>{selectedSeatWorker.code}</strong> ·{' '}
                        {selectedSeatWorker.fullName}
                      </span>
                    </>
                  ) : (
                    <span className="text-[10px] text-slate-400">
                      Chưa có Worker Runtime Overlay
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 pt-1 border-t border-slate-200/80">
                {selectedSeatWorker ? (
                  <>
                    <WorkerAvatar worker={selectedSeatWorker} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-slate-900 truncate">
                        {selectedSeatWorker.code} · {selectedSeatWorker.fullName}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {selectedSeatWorker.skillLevel} · {selectedSeatWorker.status}
                      </div>
                    </div>
                  </>
                ) : (
                  <span className="text-[11px] text-amber-700 font-medium">
                    Seat trống — chưa gán Công nhân thực thi
                  </span>
                )}
              </div>
            )}
          </section>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3.5 text-center text-slate-500 text-[11px] leading-relaxed">
            Click vào một Seat trên CAD Map (hoặc kéo thả từ danh sách bên trái) để xem kiểm tra nghiệp vụ và xác nhận điều phối.
          </div>
        )}

        {/* TAB 1: BAG PRODUCTION DISPATCH (DEMO) */}
        {rightTab === 'BAG_DISPATCH' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-600" />
                <span>Preview điều phối Bag</span>
              </h3>
              <span className="font-mono-tabular text-[11px] text-slate-600">
                {selectedBags.length} Bag · {totalSelectedQty} SP
              </span>
            </div>

            {selectedBags.length === 0 ? (
              <div className="rounded-md border border-slate-200 p-3 text-[11px] text-slate-500">
                Chọn 1 hoặc nhiều Bag ở panel bên trái để highlight nguồn lực phù hợp trên bản đồ.
              </div>
            ) : (
              <>
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 mes-scroll">
                  {selectedBags.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-slate-200 bg-white"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-tabular text-[11px] font-semibold text-slate-900 truncate">
                          {b.code}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {b.operationName.split('·')[0].trim()} · {b.productName}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[11px] font-semibold text-slate-800 shrink-0">
                        {b.quantity} SP
                      </span>
                    </div>
                  ))}
                </div>

                {/* Validation feedback for selected Seat */}
                {selectedSeat && bagEligibility && (
                  <div
                    className={`rounded-md border p-2.5 text-[11px] space-y-1 ${
                      bagEligibility.eligible
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <div className="flex items-start gap-1.5 font-medium">
                      {bagEligibility.eligible ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <span>{bagEligibility.reason}</span>
                    </div>
                    {bagEligibility.warning && (
                      <div className="flex items-start gap-1.5 text-[10px] text-amber-800 pl-5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{bagEligibility.warning}</span>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!selectedSeat || !bagEligibility?.eligible}
                  onClick={() => {
                    if (selectedSeat && bagEligibility?.eligible) {
                      onConfirmBagDispatch(
                        selectedSeat.id,
                        selectedBags.map((b) => b.id)
                      );
                    }
                  }}
                  className="w-full py-2 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  Xác nhận điều phối ({selectedBags.length} Bag)
                </button>

                {/* Recommended Seats on Active Floor */}
                {recommendedSeats.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="text-[11px] font-medium text-slate-600">
                      Đề xuất Seat phù hợp (Demo):
                    </div>
                    <div className="space-y-1">
                      {recommendedSeats.map(({ seat, wc, worker, machine }) => (
                        <button
                          key={seat.id}
                          type="button"
                          onClick={() => onSelectTargetSeat(seat)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-left transition-colors ${
                            selectedSeat?.id === seat.id
                              ? 'border-emerald-500 bg-emerald-50/60'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-mono-tabular text-[11px] font-semibold text-slate-900 truncate">
                              {seat.code}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {wc.code} ·{' '}
                              {machine
                                ? machine.assetCode
                                : worker
                                ? `${worker.code} · ${worker.fullName}`
                                : '—'}
                            </div>
                          </div>
                          <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                            {seat.bags.length} Bag
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* TAB 2: ASSIGN WORKER / MACHINE TO SEAT (UC-05) */}
        {rightTab === 'RESOURCE_ASSIGN' && (
          <section className="space-y-3.5">
            {!selectedSeat ? (
              <div className="text-[11px] text-slate-500">
                Chọn một Seat trên bản đồ để gán hoặc thay đổi Công nhân / Máy theo UC-05.
              </div>
            ) : (
              <>
                {/* Machine Assignment (only HUMAN_MACHINE) */}
                {selectedSeat.executionMode === 'HUMAN_MACHINE' && (
                  <div className="space-y-2 p-2.5 rounded-lg border border-slate-200 bg-white">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900 text-[11px]">
                      <Cpu className="w-3.5 h-3.5 text-sky-600" />
                      <span>Gán Máy chính (1:1 · UC-05)</span>
                    </div>

                    <select
                      aria-label="Chọn máy gán vào Seat"
                      value={pickedMachineId}
                      onChange={(e) => setPickedMachineId(e.target.value)}
                      className="w-full h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800"
                    >
                      <option value="">-- Chọn máy đủ điều kiện --</option>
                      {candidateMachines.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.assetCode} · {m.name} {m.assignedSeatId ? '(Đã gán)' : '(Trống)'}
                        </option>
                      ))}
                    </select>

                    {machineAssignCheck && (
                      <div
                        className={`text-[10px] p-2 rounded border ${
                          machineAssignCheck.eligible
                            ? 'bg-sky-50 border-sky-200 text-sky-900'
                            : 'bg-red-50 border-red-200 text-red-900'
                        }`}
                      >
                        {machineAssignCheck.reason}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!effectiveMachineCandidate || !machineAssignCheck?.eligible}
                      onClick={() => {
                        if (effectiveMachineCandidate && machineAssignCheck?.eligible) {
                          onConfirmAssignMachine(selectedSeat.id, effectiveMachineCandidate.id);
                          setPickedMachineId('');
                        }
                      }}
                      className="w-full py-1.5 px-3 rounded bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] font-semibold transition-colors"
                    >
                      Xác nhận gán Máy
                    </button>
                  </div>
                )}

                {/* Worker Assignment (Primary for HUMAN_ONLY, Runtime Overlay for HUMAN_MACHINE) */}
                <div className="space-y-2 p-2.5 rounded-lg border border-slate-200 bg-white">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 text-[11px]">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    <span>
                      {selectedSeat.executionMode === 'HUMAN_MACHINE'
                        ? 'Gán Worker Runtime Overlay'
                        : 'Gán Công nhân chính (1:1 · UC-05)'}
                    </span>
                  </div>

                  <select
                    aria-label="Chọn công nhân gán vào Seat"
                    value={pickedWorkerId}
                    onChange={(e) => setPickedWorkerId(e.target.value)}
                    className="w-full h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800"
                  >
                    <option value="">-- Chọn công nhân --</option>
                    {candidateWorkers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.code} · {w.fullName} {w.assignedSeatId ? '(Có Seat)' : '(Chưa gán)'}
                      </option>
                    ))}
                  </select>

                  {workerAssignCheck && (
                    <div
                      className={`text-[10px] p-2 rounded border ${
                        workerAssignCheck.eligible
                          ? 'bg-blue-50 border-blue-200 text-blue-900'
                          : 'bg-red-50 border-red-200 text-red-900'
                      }`}
                    >
                      <div>{workerAssignCheck.reason}</div>
                      {workerAssignCheck.warning && (
                        <div className="text-amber-700 mt-1">{workerAssignCheck.warning}</div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!effectiveWorkerCandidate || !workerAssignCheck?.eligible}
                    onClick={() => {
                      if (effectiveWorkerCandidate && workerAssignCheck?.eligible) {
                        onConfirmAssignWorker(selectedSeat.id, effectiveWorkerCandidate.id);
                        setPickedWorkerId('');
                      }
                    }}
                    className="w-full py-1.5 px-3 rounded bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] font-semibold transition-colors"
                  >
                    {selectedSeat.executionMode === 'HUMAN_MACHINE'
                      ? 'Xác nhận Worker Overlay'
                      : 'Xác nhận gán Công nhân'}
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* Footer note */}
      <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-500 leading-snug shrink-0">
        Quy tắc giao Bag & đề xuất là mô phỏng Demo; ràng buộc gán Worker/Machine tuân thủ UC-05.
      </div>
    </aside>
  );
};
