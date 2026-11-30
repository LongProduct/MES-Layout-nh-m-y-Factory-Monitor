import {
  BagExecutionStatus,
  BagItem,
  Building,
  Floor,
  FloorLayout,
  Machine,
  ProductionLine,
  SearchResultItem,
  Seat,
  SemanticZoomTier,
  UnitCanvasFrame,
  Workcenter,
  Worker,
} from '../types/mes';

/**
 * Normalize Vietnamese text for diacritic-insensitive and case-insensitive search (US-MS-03)
 */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function formatElapsed(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatIdleDuration(minutes?: number): string {
  if (minutes === undefined || minutes === null) return '0p';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0) return `${hrs}g ${mins}p`;
  return `${mins}p`;
}

export function getSemanticZoomTier(scale: number): SemanticZoomTier {
  if (scale < 0.44) return 'SITE_OVERVIEW';
  if (scale < 0.74) return 'UNIT_OVERVIEW';
  if (scale < 1.18) return 'LINE_WC';
  return 'SEAT_DETAIL';
}

export function getSemanticZoomLabel(tier: SemanticZoomTier): string {
  switch (tier) {
    case 'SITE_OVERVIEW':
      return 'Tổng quan Khu vực';
    case 'UNIT_OVERVIEW':
      return 'Tổng quan Phân xưởng';
    case 'LINE_WC':
      return 'Dây chuyền & Workcenter';
    case 'SEAT_DETAIL':
      return 'Chi tiết Seat';
  }
}

export interface StatusVisualConfig {
  label: string;
  shortLabel: string;
  dotColor: string;
  borderColor: string;
  textColor: string;
  softBg: string;
  isVerified: boolean;
}

const STATUS_MAP: Record<BagExecutionStatus, StatusVisualConfig> = {
  IN: {
    label: 'IN · Nhận hàng',
    shortLabel: 'IN',
    dotColor: '#EAB308', // Yellow
    borderColor: '#EAB308',
    textColor: '#A16207',
    softBg: '#FEFCE8',
    isVerified: true,
  },
  SETUP: {
    label: 'SETUP · Chuẩn bị',
    shortLabel: 'SETUP',
    dotColor: '#2563EB', // Blue
    borderColor: '#2563EB',
    textColor: '#1D4ED8',
    softBg: '#EFF6FF',
    isVerified: true,
  },
  ON: {
    label: 'ON · Đang chạy',
    shortLabel: 'ON',
    dotColor: '#16A34A', // Green
    borderColor: '#16A34A',
    textColor: '#15803D',
    softBg: '#F0FDF4',
    isVerified: true,
  },
  OFF: {
    label: 'OFF · Kết thúc công đoạn',
    shortLabel: 'OFF',
    dotColor: '#EA580C', // Orange
    borderColor: '#EA580C',
    textColor: '#C2410C',
    softBg: '#FFF7ED',
    isVerified: true,
  },
  OUT: {
    label: 'OUT · Đã xuất',
    shortLabel: 'OUT',
    dotColor: '#64748B', // Gray
    borderColor: '#94A3B8',
    textColor: '#475569',
    softBg: '#F8FAFC',
    isVerified: true,
  },
  // Unverified statuses -> Neutral fallback (per requirements: do not invent business mapping)
  PLUGIN: {
    label: 'PLUGIN · Chưa xác minh màu',
    shortLabel: 'PLUGIN',
    dotColor: '#94A3B8',
    borderColor: '#CBD5E1',
    textColor: '#475569',
    softBg: '#F8FAFC',
    isVerified: false,
  },
  PAUSE: {
    label: 'PAUSE · Chưa xác minh màu',
    shortLabel: 'PAUSE',
    dotColor: '#94A3B8',
    borderColor: '#CBD5E1',
    textColor: '#475569',
    softBg: '#F8FAFC',
    isVerified: false,
  },
  PENDING: {
    label: 'PENDING · Chưa xác minh màu',
    shortLabel: 'PENDING',
    dotColor: '#94A3B8',
    borderColor: '#CBD5E1',
    textColor: '#475569',
    softBg: '#F8FAFC',
    isVerified: false,
  },
};

export const MULTI_BAG_NEUTRAL_FALLBACK: StatusVisualConfig = {
  label: 'Nhiều Bag · Chưa xác minh ưu tiên',
  shortLabel: 'MULTI',
  dotColor: '#64748B',
  borderColor: '#94A3B8',
  textColor: '#334155',
  softBg: '#F8FAFC',
  isVerified: false,
};

export const EMPTY_SEAT_VISUAL: StatusVisualConfig = {
  label: 'Trống · Chưa có Bag',
  shortLabel: 'IDLE',
  dotColor: '#CBD5E1',
  borderColor: '#E2E8F0',
  textColor: '#64748B',
  softBg: '#FFFFFF',
  isVerified: true,
};

/**
 * Determine Seat visual state strictly from runtime Bag(s).
 * Note: When Seat has multiple Bags with mixed statuses, per Section 10 ("chưa có quy tắc chọn màu khi một Seat chứa nhiều Bag"),
 * return neutral fallback unless all bags share the same verified status.
 */
export function getSeatStatusVisual(bags: BagItem[]): {
  visual: StatusVisualConfig;
  primaryBag: BagItem | null;
  hasMixedUnverifiedRule: boolean;
} {
  if (!bags || bags.length === 0) {
    return { visual: EMPTY_SEAT_VISUAL, primaryBag: null, hasMixedUnverifiedRule: false };
  }

  const primaryBag = bags[0];
  if (bags.length === 1) {
    return {
      visual: STATUS_MAP[primaryBag.status],
      primaryBag,
      hasMixedUnverifiedRule: !STATUS_MAP[primaryBag.status].isVerified,
    };
  }

  const uniqueStatuses = new Set(bags.map((b) => b.status));
  if (uniqueStatuses.size === 1) {
    const onlyStatus = primaryBag.status;
    return {
      visual: STATUS_MAP[onlyStatus],
      primaryBag,
      hasMixedUnverifiedRule: !STATUS_MAP[onlyStatus].isVerified,
    };
  }

  return {
    visual: MULTI_BAG_NEUTRAL_FALLBACK,
    primaryBag,
    hasMixedUnverifiedRule: true,
  };
}

export function getStatusVisualByCode(status: BagExecutionStatus): StatusVisualConfig {
  return STATUS_MAP[status];
}

export interface WorkloadVisualConfig {
  label: string;
  borderColor: string;
  bgColor: string;
  textColor: string;
  dotColor: string;
}

export function getBagWorkloadVisual(bagCount: number): WorkloadVisualConfig {
  if (bagCount === 0) {
    return {
      label: '0 Bag (Trống)',
      borderColor: '#CBD5E1',
      bgColor: '#FFFFFF',
      textColor: '#64748B',
      dotColor: '#CBD5E1',
    };
  }
  if (bagCount <= 3) {
    return {
      label: `${bagCount} Bag (Thấp)`,
      borderColor: '#2563EB',
      bgColor: '#EFF6FF',
      textColor: '#1D4ED8',
      dotColor: '#2563EB',
    };
  }
  if (bagCount <= 10) {
    return {
      label: `${bagCount} Bag (Trung bình)`,
      borderColor: '#D97706',
      bgColor: '#FFFBEB',
      textColor: '#B45309',
      dotColor: '#D97706',
    };
  }
  return {
    label: `${bagCount} Bag (Tải cao)`,
    borderColor: '#DC2626',
    bgColor: '#FEF2F2',
    textColor: '#B91C1C',
    dotColor: '#DC2626',
  };
}

/**
 * Cross-floor US-MS-03 Search across Line, WC, Seat, Worker, Machine (contains), MO (exact/prefix),
 * and Bag Search (demo extension). Resolves exact target Floor coordinates for auto floor-switching.
 */
export function searchFactoryLayout(
  query: string,
  params: {
    lines: ProductionLine[];
    workcenters: Workcenter[];
    seats: Seat[];
    workers: Worker[];
    machines: Machine[];
    buildings?: Building[];
    floors?: Floor[];
    floorLayouts?: Record<string, FloorLayout>;
    unitFrames?: UnitCanvasFrame[];
  }
): SearchResultItem[] {
  const q = normalizeVietnamese(query);
  if (!q) return [];

  const MAX_RESULTS = 100;
  const {
    lines,
    workcenters,
    seats,
    workers,
    machines,
    buildings = [],
    floors = [],
    floorLayouts = {},
    unitFrames,
  } = params;
  const results: SearchResultItem[] = [];

  const buildingMap = new Map(buildings.map((b) => [b.id, b]));
  const floorMap = new Map(floors.map((f) => [f.id, f]));

  const frameOffsetMap = new Map<string, { x: number; y: number }>();
  if (unitFrames) {
    for (const f of unitFrames) {
      frameOffsetMap.set(f.unit.id, { x: f.offsetX, y: f.offsetY });
    }
  }
  const getUnitOffset = (unitId: string) => frameOffsetMap.get(unitId) ?? { x: 0, y: 0 };

  const getLocationLabel = (buildingId?: string, floorId?: string) => {
    const b = buildingId ? buildingMap.get(buildingId) : undefined;
    const f = floorId ? floorMap.get(floorId) : undefined;
    if (b && f) return `${b.code} · ${f.shortLabel}`;
    if (f) return f.shortLabel;
    return '';
  };

  const getLineBox = (line: ProductionLine) => {
    if (line.floorId && floorLayouts[line.floorId]?.lineFrames[line.id]) {
      return floorLayouts[line.floorId].lineFrames[line.id];
    }
    const off = getUnitOffset(line.unitId);
    return { x: off.x + line.x, y: off.y + line.y, w: line.w, h: line.h };
  };

  const getWcBox = (wc: Workcenter) => {
    if (wc.floorId && floorLayouts[wc.floorId]?.wcFrames[wc.id]) {
      return floorLayouts[wc.floorId].wcFrames[wc.id];
    }
    const off = getUnitOffset(wc.unitId);
    return { x: off.x + wc.x, y: off.y + wc.y, w: wc.w, h: wc.h };
  };

  const wcMap = new Map(workcenters.map((w) => [w.id, w]));
  const workerMap = new Map(workers.map((w) => [w.id, w]));
  const machineMap = new Map(machines.map((m) => [m.id, m]));

  // 1. Lines (contains)
  for (const line of lines) {
    if (results.length >= MAX_RESULTS) break;
    if (
      normalizeVietnamese(line.code).includes(q) ||
      normalizeVietnamese(line.name).includes(q)
    ) {
      const b = line.buildingId ? buildingMap.get(line.buildingId) : undefined;
      const f = line.floorId ? floorMap.get(line.floorId) : undefined;
      const loc = getLocationLabel(line.buildingId, line.floorId);
      results.push({
        id: `line:${line.id}`,
        type: 'LINE',
        code: line.code,
        title: line.name,
        subtitle: `Dây chuyền · ${line.code}${loc ? ` · ${loc}` : ''}`,
        targetLineId: line.id,
        siteId: line.siteId,
        unitId: line.unitId,
        buildingId: line.buildingId,
        floorId: line.floorId,
        buildingCode: b?.code,
        floorCode: f?.shortLabel,
        floorName: f?.name,
        focusBox: getLineBox(line),
      });
    }
  }

  // 2. Workcenters (contains)
  for (const wc of workcenters) {
    if (results.length >= MAX_RESULTS) break;
    if (
      normalizeVietnamese(wc.code).includes(q) ||
      normalizeVietnamese(wc.name).includes(q)
    ) {
      const b = wc.buildingId ? buildingMap.get(wc.buildingId) : undefined;
      const f = wc.floorId ? floorMap.get(wc.floorId) : undefined;
      const loc = getLocationLabel(wc.buildingId, wc.floorId);
      results.push({
        id: `wc:${wc.id}`,
        type: 'WORKCENTER',
        code: wc.code,
        title: wc.name,
        subtitle: `Workcenter · ${wc.parentType === 'UNIT' ? 'Trực thuộc Unit' : 'Thuộc Line'}${loc ? ` · ${loc}` : ''}`,
        targetWcId: wc.id,
        siteId: wc.siteId,
        unitId: wc.unitId,
        buildingId: wc.buildingId,
        floorId: wc.floorId,
        buildingCode: b?.code,
        floorCode: f?.shortLabel,
        floorName: f?.name,
        focusBox: getWcBox(wc),
      });
    }
  }

  // 3..7 Seats, Workers, Machines, MOs, and Bag Search (demo extension)
  for (const seat of seats) {
    if (results.length >= MAX_RESULTS) break;
    const wc = wcMap.get(seat.wcId);
    if (!wc) continue;
    const wcBox = getWcBox(wc);
    const absX = wcBox.x + seat.x;
    const absY = wcBox.y + seat.y;
    const b = seat.buildingId ? buildingMap.get(seat.buildingId) : undefined;
    const f = seat.floorId ? floorMap.get(seat.floorId) : undefined;
    const loc = getLocationLabel(seat.buildingId, seat.floorId);

    if (
      normalizeVietnamese(seat.code).includes(q) ||
      normalizeVietnamese(seat.name).includes(q)
    ) {
      results.push({
        id: `seat:${seat.id}`,
        type: 'SEAT',
        code: seat.code,
        title: seat.name,
        subtitle: `Seat · ${wc.code}${loc ? ` · ${loc}` : ''}`,
        targetSeatId: seat.id,
        targetWcId: wc.id,
        siteId: seat.siteId,
        unitId: seat.unitId,
        buildingId: seat.buildingId,
        floorId: seat.floorId,
        buildingCode: b?.code,
        floorCode: f?.shortLabel,
        floorName: f?.name,
        focusBox: { x: absX, y: absY, w: 64, h: 64 },
      });
      if (results.length >= MAX_RESULTS) break;
    }

    const activeWorkerId = seat.workerId ?? seat.overlayWorkerId ?? null;
    if (activeWorkerId) {
      const worker = workerMap.get(activeWorkerId);
      if (
        worker &&
        (normalizeVietnamese(worker.code).includes(q) ||
          normalizeVietnamese(worker.fullName).includes(q))
      ) {
        results.push({
          id: `worker:${worker.id}:${seat.id}`,
          type: 'WORKER',
          code: worker.code,
          title: worker.fullName,
          subtitle: `Công nhân tại ${seat.code} · ${wc.code}${loc ? ` · ${loc}` : ''}`,
          targetSeatId: seat.id,
          targetWcId: wc.id,
          siteId: seat.siteId,
          unitId: seat.unitId,
          buildingId: seat.buildingId,
          floorId: seat.floorId,
          buildingCode: b?.code,
          floorCode: f?.shortLabel,
          floorName: f?.name,
          focusBox: { x: absX, y: absY, w: 64, h: 64 },
        });
        if (results.length >= MAX_RESULTS) break;
      }
    }

    if (seat.machineId) {
      const machine = machineMap.get(seat.machineId);
      if (
        machine &&
        (normalizeVietnamese(machine.assetCode).includes(q) ||
          normalizeVietnamese(machine.name).includes(q))
      ) {
        results.push({
          id: `machine:${machine.id}:${seat.id}`,
          type: 'MACHINE',
          code: machine.assetCode,
          title: machine.name,
          subtitle: `Máy tại ${seat.code} · ${wc.code}${loc ? ` · ${loc}` : ''}`,
          targetSeatId: seat.id,
          targetWcId: wc.id,
          siteId: seat.siteId,
          unitId: seat.unitId,
          buildingId: seat.buildingId,
          floorId: seat.floorId,
          buildingCode: b?.code,
          floorCode: f?.shortLabel,
          floorName: f?.name,
          focusBox: { x: absX, y: absY, w: 64, h: 64 },
        });
        if (results.length >= MAX_RESULTS) break;
      }
    }

    // 6. MO exact or prefix match (deduplicated per Seat+MO)
    const seenMoForSeat = new Set<string>();
    for (const bag of seat.bags) {
      if (results.length >= MAX_RESULTS) break;
      const moNorm = normalizeVietnamese(bag.moCode);
      if (!seenMoForSeat.has(bag.moCode) && (moNorm === q || moNorm.startsWith(q))) {
        seenMoForSeat.add(bag.moCode);
        results.push({
          id: `mo:${bag.moCode}:${seat.id}:${bag.id}`,
          type: 'MO',
          code: bag.moCode,
          title: `${bag.code} · ${bag.productName}`,
          subtitle: `Lệnh SX tại ${seat.code} · ${bag.status}${loc ? ` · ${loc}` : ''}`,
          targetSeatId: seat.id,
          targetWcId: wc.id,
          siteId: seat.siteId,
          unitId: seat.unitId,
          buildingId: seat.buildingId,
          floorId: seat.floorId,
          buildingCode: b?.code,
          floorCode: f?.shortLabel,
          floorName: f?.name,
          focusBox: { x: absX, y: absY, w: 196, h: 116 },
        });
        if (results.length >= MAX_RESULTS) break;
      }

      // 7. Bag Search (Demo extension — matches Bag code or product name)
      const bagCodeNorm = normalizeVietnamese(bag.code);
      const prodNorm = normalizeVietnamese(bag.productName);
      if (bagCodeNorm.includes(q) || (q.length >= 3 && prodNorm.includes(q))) {
        results.push({
          id: `bag:${bag.id}:${seat.id}`,
          type: 'BAG',
          code: bag.code,
          title: bag.productName,
          subtitle: `Bag (Demo) tại ${seat.code} · ${bag.status}${loc ? ` · ${loc}` : ''}`,
          targetSeatId: seat.id,
          targetWcId: wc.id,
          siteId: seat.siteId,
          unitId: seat.unitId,
          buildingId: seat.buildingId,
          floorId: seat.floorId,
          buildingCode: b?.code,
          floorCode: f?.shortLabel,
          floorName: f?.name,
          focusBox: { x: absX, y: absY, w: 120, h: 96 },
        });
        if (results.length >= MAX_RESULTS) break;
      }
    }
  }

  return results;
}
