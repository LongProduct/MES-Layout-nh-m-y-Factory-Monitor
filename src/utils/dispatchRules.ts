import {
  DispatchPendingBag,
  DispatchTargetEligibility,
  Machine,
  Seat,
  Workcenter,
  Worker,
} from '../types/mes';
import { MANUFACTURING_ORDERS, PRODUCTION_UNITS, WORKCENTERS } from '../data/mockFactoryData';

/**
 * Generate Demo Pending Bags waiting for Dispatch across all Sites/Units/Operations.
 * Kept strictly separate from the 2,400 parent / 1,200 child Bags already on Seats.
 */
export function buildInitialDispatchQueue(): DispatchPendingBag[] {
  const specs: Array<{
    unitId: string;
    operationName: string;
    requiredMode: 'HUMAN_ONLY' | 'HUMAN_MACHINE';
    priority: 'URGENT' | 'HIGH' | 'NORMAL';
    qty: number;
    targetQty: number;
    waitMin: number;
    type: 'STANDARD' | 'REWORK' | 'SAMPLE';
  }> = [
    // Floor 1 CAD (Unit 1 KTCT) operations - Laser, Setting, Filling, Polish, PUK, MM, STAMP
    { unitId: 'unit-ktct', operationName: 'Laser · Hàn & Khắc Laser', requiredMode: 'HUMAN_MACHINE', priority: 'URGENT', qty: 18, targetQty: 24, waitMin: 42, type: 'STANDARD' },
    { unitId: 'unit-ktct', operationName: 'Setting · Gắn đá & Chấu', requiredMode: 'HUMAN_ONLY', priority: 'URGENT', qty: 24, targetQty: 30, waitMin: 38, type: 'STANDARD' },
    { unitId: 'unit-ktct', operationName: 'Filling · Giũa & Nguội tinh', requiredMode: 'HUMAN_ONLY', priority: 'HIGH', qty: 16, targetQty: 20, waitMin: 27, type: 'STANDARD' },
    { unitId: 'unit-ktct', operationName: 'Polish · Đánh bóng hoàn thiện', requiredMode: 'HUMAN_MACHINE', priority: 'HIGH', qty: 22, targetQty: 28, waitMin: 24, type: 'STANDARD' },
    { unitId: 'unit-ktct', operationName: 'PUK · Hàn vi điểm PUK', requiredMode: 'HUMAN_MACHINE', priority: 'NORMAL', qty: 10, targetQty: 12, waitMin: 19, type: 'REWORK' },
    { unitId: 'unit-ktct', operationName: 'MM · Gia công MM & Tạo dáng', requiredMode: 'HUMAN_MACHINE', priority: 'HIGH', qty: 20, targetQty: 25, waitMin: 31, type: 'STANDARD' },
    { unitId: 'unit-ktct', operationName: 'STAMP · Đóng dấu tuổi & Logo', requiredMode: 'HUMAN_ONLY', priority: 'NORMAL', qty: 35, targetQty: 40, waitMin: 15, type: 'STANDARD' },
    { unitId: 'unit-ktct', operationName: 'Setting · Gắn đá & Chấu', requiredMode: 'HUMAN_ONLY', priority: 'HIGH', qty: 14, targetQty: 18, waitMin: 22, type: 'SAMPLE' },
    { unitId: 'unit-ktct', operationName: 'Laser · Hàn & Khắc Laser', requiredMode: 'HUMAN_MACHINE', priority: 'NORMAL', qty: 12, targetQty: 16, waitMin: 14, type: 'STANDARD' },
    { unitId: 'unit-ktct', operationName: 'Polish · Đánh bóng hoàn thiện', requiredMode: 'HUMAN_MACHINE', priority: 'URGENT', qty: 28, targetQty: 32, waitMin: 47, type: 'STANDARD' },
    // Other HCM Units
    { unitId: 'unit-sx', operationName: 'Setting · Gắn đá & Chấu', requiredMode: 'HUMAN_ONLY', priority: 'URGENT', qty: 30, targetQty: 36, waitMin: 35, type: 'STANDARD' },
    { unitId: 'unit-sx', operationName: 'Filling · Giũa & Nguội tinh', requiredMode: 'HUMAN_ONLY', priority: 'HIGH', qty: 25, targetQty: 30, waitMin: 29, type: 'STANDARD' },
    { unitId: 'unit-sx', operationName: 'Polish · Đánh bóng hoàn thiện', requiredMode: 'HUMAN_MACHINE', priority: 'NORMAL', qty: 18, targetQty: 24, waitMin: 16, type: 'STANDARD' },
    { unitId: 'unit-htj', operationName: 'Laser · Hàn & Khắc Laser', requiredMode: 'HUMAN_MACHINE', priority: 'URGENT', qty: 15, targetQty: 20, waitMin: 41, type: 'STANDARD' },
    { unitId: 'unit-htj', operationName: 'MM · Gia công MM & Tạo dáng', requiredMode: 'HUMAN_MACHINE', priority: 'HIGH', qty: 20, targetQty: 25, waitMin: 21, type: 'SAMPLE' },
    { unitId: 'unit-duc', operationName: 'Đúc chân không & Cắt ti', requiredMode: 'HUMAN_MACHINE', priority: 'HIGH', qty: 24, targetQty: 30, waitMin: 33, type: 'STANDARD' },
    { unitId: 'unit-qc', operationName: 'Kiểm định Quang phổ XRF & QC', requiredMode: 'HUMAN_ONLY', priority: 'URGENT', qty: 40, targetQty: 45, waitMin: 50, type: 'STANDARD' },
    { unitId: 'unit-kho', operationName: 'Đóng gói & Niêm phong', requiredMode: 'HUMAN_ONLY', priority: 'NORMAL', qty: 50, targetQty: 60, waitMin: 18, type: 'STANDARD' },
    // Binh Duong & Ha Noi Units
    { unitId: 'unit-xu', operationName: 'Polish · Đánh bóng hoàn thiện', requiredMode: 'HUMAN_MACHINE', priority: 'HIGH', qty: 26, targetQty: 30, waitMin: 28, type: 'STANDARD' },
    { unitId: 'unit-xm', operationName: 'Xi mạ điện phân Rhodium', requiredMode: 'HUMAN_MACHINE', priority: 'URGENT', qty: 32, targetQty: 40, waitMin: 37, type: 'STANDARD' },
    { unitId: 'unit-gd', operationName: 'Setting · Gắn đá & Chấu', requiredMode: 'HUMAN_ONLY', priority: 'URGENT', qty: 18, targetQty: 22, waitMin: 44, type: 'STANDARD' },
    { unitId: 'unit-tm3d', operationName: 'In Sáp 3D & Tạo khuôn', requiredMode: 'HUMAN_MACHINE', priority: 'HIGH', qty: 16, targetQty: 20, waitMin: 25, type: 'SAMPLE' },
  ];

  const unitMap = new Map(PRODUCTION_UNITS.map((u) => [u.id, u]));
  const wcByUnit = new Map<string, Workcenter[]>();
  for (const wc of WORKCENTERS) {
    const arr = wcByUnit.get(wc.unitId);
    if (arr) arr.push(wc);
    else wcByUnit.set(wc.unitId, [wc]);
  }

  return specs.map((sp, idx) => {
    const unit = unitMap.get(sp.unitId);
    const matchingWc = (wcByUnit.get(sp.unitId) ?? []).find(
      (w) => w.operationName === sp.operationName
    );
    const mo = MANUFACTURING_ORDERS[(idx * 11) % MANUFACTURING_ORDERS.length];
    return {
      id: `qbag-${idx + 1}`,
      code: `BAG-DSP-${String(idx + 101).padStart(4, '0')}`,
      moCode: mo.code,
      group: mo.productCategory,
      type: sp.type,
      productName: mo.productName,
      quantity: sp.qty,
      targetQty: sp.targetQty,
      operationName: matchingWc?.operationName ?? sp.operationName,
      requiredMode: matchingWc?.executionMode ?? sp.requiredMode,
      priority: sp.priority,
      siteId: unit?.siteId ?? 'site-svg-hcm',
      unitId: sp.unitId,
      waitingMinutes: sp.waitMin,
    };
  });
}

/**
 * Evaluate whether a Seat is eligible to receive selected DispatchPendingBag(s) (Demo flow).
 * Protects MES executionMode, resource readiness, and Worker manual custody constraints.
 */
export function evaluateBagDispatchTarget(params: {
  seat: Seat;
  wc: Workcenter | undefined;
  selectedBags: DispatchPendingBag[];
  worker: Worker | undefined;
  machine: Machine | undefined;
  allSeats: Seat[];
}): DispatchTargetEligibility {
  const { seat, wc, selectedBags, worker, machine, allSeats } = params;

  if (selectedBags.length === 0) {
    return { eligible: false, reason: 'Chưa chọn Bag chờ điều phối.' };
  }
  if (seat.configStatus !== 'ACTIVE' || !wc || wc.configStatus !== 'ACTIVE') {
    return {
      eligible: false,
      reason: `Seat hoặc Workcenter đang ở trạng thái ${seat.configStatus} (không thể nhận Bag).`,
    };
  }

  // Check operation & execution mode match for every selected bag
  for (const bag of selectedBags) {
    if (wc.operationName !== bag.operationName) {
      return {
        eligible: false,
        reason: `Sai công đoạn: Bag ${bag.code} yêu cầu "${bag.operationName}", Seat thuộc "${wc.operationName}".`,
      };
    }
    if (seat.executionMode !== bag.requiredMode) {
      return {
        eligible: false,
        reason: `Sai chế độ thực thi: yêu cầu ${bag.requiredMode}, Seat là ${seat.executionMode}.`,
      };
    }
  }

  // Resource mapping validation
  if (seat.executionMode === 'HUMAN_ONLY') {
    if (!seat.workerId || !worker) {
      return {
        eligible: false,
        reason: 'Seat HUMAN_ONLY chưa được gán Công nhân thực thi.',
      };
    }
    if (worker.isAbsentToday || worker.status === 'ABSENT') {
      return {
        eligible: false,
        reason: `Công nhân ${worker.code} đang vắng mặt hôm nay.`,
      };
    }
    // Single manual execution rule: worker cannot hold ON/SETUP on another seat
    const hasOtherActiveManual = allSeats.some(
      (s) =>
        s.id !== seat.id &&
        s.executionMode === 'HUMAN_ONLY' &&
        s.workerId === worker.id &&
        s.bags.some((b) => b.status === 'ON' || b.status === 'SETUP')
    );
    if (hasOtherActiveManual) {
      return {
        eligible: false,
        reason: `${worker.code} đang thao tác ON/SETUP tại Seat khác (giới hạn 1 execution thao tác tay).`,
      };
    }
  } else {
    // HUMAN_MACHINE
    if (!seat.machineId || !machine) {
      return {
        eligible: false,
        reason: 'Seat HUMAN_MACHINE chưa được gán Máy 1:1.',
      };
    }
    if (machine.runtimeStatus === 'MAINTENANCE' || machine.runtimeStatus === 'OFFLINE') {
      return {
        eligible: false,
        reason: `Máy ${machine.assetCode} đang ${machine.runtimeStatus}, không thể nhận Bag.`,
      };
    }
    const warning = !worker
      ? 'Máy chưa có Worker runtime overlay (có thể bổ sung người vận hành sau).'
      : undefined;
    return {
      eligible: true,
      reason: `Hợp lệ · Máy ${machine.assetCode} sẵn sàng tiếp nhận ${selectedBags.length} Bag.`,
      warning,
    };
  }

  const warning =
    seat.bags.length >= 12
      ? `Seat đang có ${seat.bags.length} Bag (tải cao).`
      : undefined;

  return {
    eligible: true,
    reason: `Hợp lệ · ${worker?.code ?? seat.code} sẵn sàng tiếp nhận ${selectedBags.length} Bag.`,
    warning,
  };
}

/**
 * Evaluate MES UC-05 rules for assigning/replacing a Worker on a Seat
 * (Distinct from Bag Production Dispatch!).
 */
export function evaluateWorkerAssignment(params: {
  seat: Seat;
  wc: Workcenter | undefined;
  worker: Worker;
  allSeats: Seat[];
}): DispatchTargetEligibility {
  const { seat, wc, worker, allSeats } = params;

  if (seat.configStatus !== 'ACTIVE' || !wc || wc.configStatus !== 'ACTIVE') {
    return { eligible: false, reason: 'Seat/Workcenter không ở trạng thái ACTIVE.' };
  }
  if (worker.isAbsentToday || worker.status === 'ABSENT') {
    return { eligible: false, reason: `${worker.code} đang nghỉ phép/vắng mặt hôm nay.` };
  }

  // If Seat already has a different HUMAN_ONLY worker with locked Bags (ON, PAUSE, PENDING, OFF)
  if (
    seat.executionMode === 'HUMAN_ONLY' &&
    seat.workerId &&
    seat.workerId !== worker.id
  ) {
    const lockedBag = seat.bags.find(
      (b) =>
        b.status === 'ON' ||
        b.status === 'PAUSE' ||
        b.status === 'PENDING' ||
        b.status === 'OFF'
    );
    if (lockedBag) {
      return {
        eligible: false,
        reason: `Chặn thay thế theo UC-05: Seat đang giữ Bag ${lockedBag.code} ở trạng thái ${lockedBag.status} (chỉ rời khi OUT).`,
      };
    }
  }

  // Check if worker is currently locked on another Seat
  const currentSeat = worker.assignedSeatId
    ? allSeats.find((s) => s.id === worker.assignedSeatId)
    : undefined;

  if (currentSeat && currentSeat.id !== seat.id) {
    const blockingBag = currentSeat.bags.find((b) => {
      if (currentSeat.executionMode === 'HUMAN_ONLY') {
        return (
          b.status === 'ON' ||
          b.status === 'PAUSE' ||
          b.status === 'PENDING' ||
          b.status === 'OFF'
        );
      }
      // HUMAN_MACHINE worker can leave during PLUGIN/PAUSE/PENDING/OFF, blocked during SETUP
      return b.status === 'SETUP';
    });
    if (blockingBag) {
      return {
        eligible: false,
        reason: `${worker.code} đang bị khóa custody tại ${currentSeat.code} (${blockingBag.code} · ${blockingBag.status}).`,
      };
    }
    const inBag = currentSeat.bags.find((b) => b.status === 'IN');
    if (inBag && currentSeat.wcId !== seat.wcId) {
      return {
        eligible: false,
        reason: `${worker.code} đang giữ Bag IN (${inBag.code}): chỉ được chuyển trong cùng Workcenter.`,
      };
    }
  }

  if (seat.executionMode === 'HUMAN_MACHINE' && !seat.machineId) {
    return {
      eligible: true,
      reason: `Có thể gán Worker Runtime Overlay ${worker.code}.`,
      warning: 'Seat HUMAN_MACHINE chưa có máy chính; nên gán Máy trước khi chạy sản xuất.',
    };
  }

  return {
    eligible: true,
    reason:
      seat.executionMode === 'HUMAN_MACHINE'
        ? `Hợp lệ · Gán ${worker.code} làm Worker Runtime Overlay cho máy.`
        : `Hợp lệ · Gán ${worker.code} vào Seat HUMAN_ONLY (1:1).`,
  };
}

/**
 * Evaluate MES UC-05 rules for assigning/replacing a Machine 1:1 on a HUMAN_MACHINE Seat.
 */
export function evaluateMachineAssignment(params: {
  seat: Seat;
  wc: Workcenter | undefined;
  machine: Machine;
  allSeats: Seat[];
}): DispatchTargetEligibility {
  const { seat, wc, machine, allSeats } = params;

  if (seat.configStatus !== 'ACTIVE' || !wc || wc.configStatus !== 'ACTIVE') {
    return { eligible: false, reason: 'Seat/Workcenter không ở trạng thái ACTIVE.' };
  }
  if (seat.executionMode !== 'HUMAN_MACHINE') {
    return {
      eligible: false,
      reason: 'Seat HUMAN_ONLY không được gán Máy theo quy tắc UC-05.',
    };
  }
  if (machine.runtimeStatus === 'MAINTENANCE' || machine.runtimeStatus === 'OFFLINE') {
    return {
      eligible: false,
      reason: `Máy ${machine.assetCode} đang ${machine.runtimeStatus}.`,
    };
  }

  // Machine custody lock on current Seat: "Máy chỉ gỡ/thay thế khi mọi Bag đã OUT"
  if (seat.machineId && seat.machineId !== machine.id) {
    const nonOutBag = seat.bags.find((b) => b.status !== 'OUT');
    if (nonOutBag) {
      return {
        eligible: false,
        reason: `Chặn thay máy theo UC-05: Seat còn Bag ${nonOutBag.code} (${nonOutBag.status} ≠ OUT).`,
      };
    }
  }

  // Machine uniqueness across factory
  if (machine.assignedSeatId && machine.assignedSeatId !== seat.id) {
    const sourceSeat = allSeats.find((s) => s.id === machine.assignedSeatId);
    const nonOut = sourceSeat?.bags.find((b) => b.status !== 'OUT');
    if (nonOut) {
      return {
        eligible: false,
        reason: `Máy ${machine.assetCode} đang gán tại ${sourceSeat?.code ?? 'Seat khác'} và còn Bag chưa OUT.`,
      };
    }
    return {
      eligible: false,
      reason: `Máy ${machine.assetCode} đang gán duy nhất 1:1 tại ${sourceSeat?.code ?? 'Seat khác'}.`,
    };
  }

  const eligibleWc =
    machine.eligibleWcIds.includes(wc.id) || machine.unitId === wc.unitId;
  if (!eligibleWc) {
    return {
      eligible: false,
      reason: `Máy ${machine.assetCode} (${machine.machineGroup}) không thuộc cấu hình Workcenter ${wc.code}.`,
    };
  }

  return {
    eligible: true,
    reason: `Hợp lệ · Gán Máy ${machine.assetCode} (${machine.machineGroup}) 1:1 vào ${seat.code}.`,
  };
}
