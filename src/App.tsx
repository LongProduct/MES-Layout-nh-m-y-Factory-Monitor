import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BUILDINGS,
  FLOORS,
  FLOOR_LAYOUTS,
  MACHINES,
  PRODUCTION_LINES,
  PRODUCTION_UNITS,
  SEATS,
  SITES,
  WORKCENTERS,
  WORKERS,
} from './data/mockFactoryData';
import {
  BagExecutionStatus,
  BagItem,
  BagTransferEvent,
  DemoScenario,
  DispatchPendingBag,
  DisplayMode,
  Machine,
  PageMode,
  PhysicalViewMode,
  ProductionLine,
  ProductionUnit,
  RuntimeActivityEvent,
  SearchResultItem,
  Seat,
  Workcenter,
  Worker,
} from './types/mes';
import {
  getSeatStatusVisual,
  getStatusVisualByCode,
  searchFactoryLayout,
} from './utils/vietnameseSearch';
import {
  buildInitialDispatchQueue,
  evaluateBagDispatchTarget,
  evaluateMachineAssignment,
  evaluateWorkerAssignment,
} from './utils/dispatchRules';
import { MasterLayout } from './components/MasterLayout';
import { FactoryHeader } from './components/FactoryHeader';
import { KpiOverviewBar } from './components/KpiOverviewBar';
import {
  ModeFilterValue,
  SearchToolbar,
  StatusFilterValue,
} from './components/SearchToolbar';
import { LayoutExplorer } from './components/LayoutExplorer';
import { CanvasFocusRequest, FactoryCanvas2D } from './components/FactoryCanvas2D';
import { DetailPanel } from './components/DetailPanel';
import { ResourcePanel } from './components/ResourcePanel';
import { BuilderPreviewMode } from './components/BuilderPreviewMode';
import { DispatchBagQueuePanel } from './components/DispatchBagQueuePanel';
import { DispatchTargetPanel } from './components/DispatchTargetPanel';
import { ObjectLibraryPlayground } from './components/object-library/ObjectLibraryPlayground';
import { FactoryV2Page } from './components/layout-v2/FactoryV2Page';

function formatClockTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export default function App() {
  // Scope state: Site -> Building -> Floor (Physical) + Unit -> Line (Business)
  const [selectedSiteId, setSelectedSiteId] = useState<string>(SITES[0].id);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(BUILDINGS[0].id);
  const [selectedFloorId, setSelectedFloorId] = useState<string>(FLOORS[0].id);
  const [physicalViewMode, setPhysicalViewMode] =
    useState<PhysicalViewMode>('FLOOR_LAYOUT');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('ALL_IN_SITE');
  const [selectedLineFilter, setSelectedLineFilter] = useState<string>('ALL');

  // Mode & UI layout toggles
  const [pageMode, setPageMode] = useState<PageMode>('MONITOR');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('EXECUTION_STATUS');
  const [demoScenario, setDemoScenario] = useState<DemoScenario>('LIVE');
  const [isSimulationPlaying, setIsSimulationPlaying] = useState(true);
  const [animationsPaused, setAnimationsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [activeLayoutPage, setActiveLayoutPage] = useState<'mes-layout' | 'mes-layout-2'>(
    'mes-layout-2'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [resourcePanelOpen, setResourcePanelOpen] = useState(false);
  const [isObjectLibraryOpen, setIsObjectLibraryOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const motionEnabled = !animationsPaused && !prefersReducedMotion;

  // Live Seat, Worker & Machine state: granular updates keep unaffected Seat references strictly identical
  const [liveSeats, setLiveSeats] = useState<Seat[]>(SEATS);
  const [liveWorkers, setLiveWorkers] = useState<Worker[]>(WORKERS);
  const [liveMachines, setLiveMachines] = useState<Machine[]>(MACHINES);
  const [activeTransfer, setActiveTransfer] = useState<BagTransferEvent | null>(null);
  const [activityEvents, setActivityEvents] = useState<RuntimeActivityEvent[]>([]);
  const [arrivalPulseMap, setArrivalPulseMap] = useState<Record<string, number>>({});
  const [updatePulseMap, setUpdatePulseMap] = useState<Record<string, number>>({});
  const [badgePulseMap, setBadgePulseMap] = useState<Record<string, number>>({});
  const [resourcePulseMap, setResourcePulseMap] = useState<Record<string, number>>({});

  // Dispatch Mode state (Demo Bag Queue + Resource Assignment)
  const [pendingDispatchBags, setPendingDispatchBags] = useState<DispatchPendingBag[]>(() =>
    buildInitialDispatchQueue()
  );
  const [selectedDispatchBagIds, setSelectedDispatchBagIds] = useState<string[]>([]);
  const [selectedDispatchResource, setSelectedDispatchResource] = useState<{
    kind: 'WORKER' | 'MACHINE';
    id: string;
  } | null>(null);
  const [dispatchNotice, setDispatchNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const tickCursorRef = useRef(0);
  const eventCursorRef = useRef(0);
  const transferClearRef = useRef<number | null>(null);
  const pulseTimeoutRef = useRef<number | null>(null);
  const dispatchNoticeTimerRef = useRef<number | null>(null);
  const liveSeatsRef = useRef(liveSeats);
  const liveWorkersRef = useRef(liveWorkers);
  const liveMachinesRef = useRef(liveMachines);
  liveSeatsRef.current = liveSeats;
  liveWorkersRef.current = liveWorkers;
  liveMachinesRef.current = liveMachines;

  const showDispatchNotice = useCallback((kind: 'success' | 'error', text: string) => {
    setDispatchNotice({ kind, text });
    if (dispatchNoticeTimerRef.current) {
      window.clearTimeout(dispatchNoticeTimerRef.current);
    }
    dispatchNoticeTimerRef.current = window.setTimeout(() => {
      setDispatchNotice(null);
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (transferClearRef.current) window.clearTimeout(transferClearRef.current);
      if (pulseTimeoutRef.current) window.clearTimeout(pulseTimeoutRef.current);
      if (dispatchNoticeTimerRef.current) window.clearTimeout(dispatchNoticeTimerRef.current);
    };
  }, []);

  // 1s granular elapsed timer tick (max 4 seats per second)
  useEffect(() => {
    if (demoScenario !== 'LIVE' || !isSimulationPlaying) return;
    const timer = window.setInterval(() => {
      setLiveSeats((prev) => {
        const activeIndices: number[] = [];
        for (let i = 0; i < prev.length; i++) {
          const s = prev[i];
          if (
            s.bags.some(
              (b) =>
                b.status === 'ON' ||
                b.status === 'SETUP' ||
                b.status === 'PAUSE' ||
                b.status === 'PENDING'
            )
          ) {
            activeIndices.push(i);
          }
        }
        if (activeIndices.length === 0) return prev;

        const batchSize = Math.min(4, activeIndices.length);
        const targetIndexSet = new Set<number>();
        for (let k = 0; k < batchSize; k++) {
          const idx = activeIndices[(tickCursorRef.current + k) % activeIndices.length];
          targetIndexSet.add(idx);
        }
        tickCursorRef.current = (tickCursorRef.current + batchSize) % activeIndices.length;

        const next = prev.slice();
        for (const idx of targetIndexSet) {
          const seat = prev[idx];
          next[idx] = {
            ...seat,
            bags: seat.bags.map((bag) => {
              if (bag.status === 'ON' || bag.status === 'SETUP') {
                return { ...bag, onSetupSeconds: bag.onSetupSeconds + batchSize };
              }
              if (bag.status === 'PAUSE') {
                return { ...bag, pauseSeconds: bag.pauseSeconds + batchSize };
              }
              if (bag.status === 'PENDING') {
                return { ...bag, pendingSeconds: bag.pendingSeconds + batchSize };
              }
              return bag;
            }),
          };
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [demoScenario, isSimulationPlaying]);

  // Selection state (closed by default in Layout nhà máy 2 for Maximum Canvas)
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [selectedWcId, setSelectedWcId] = useState<string | null>(null);
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);

  // Search & Filter state (US-MS-03)
  const [rawSearchQuery, setRawSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [hasActiveSearchHighlight, setHasActiveSearchHighlight] = useState(false);
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [pulsingTargetId, setPulsingTargetId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('ALL');
  const [modeFilter, setModeFilter] = useState<ModeFilterValue>('ALL');

  const [focusRequest, setFocusRequest] = useState<CanvasFocusRequest | null>(null);

  // 300ms debounce for Layout Search (US-MS-03)
  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(rawSearchQuery);
    }, 300);
    return () => window.clearTimeout(id);
  }, [rawSearchQuery]);

  // Static lookups for Buildings & Floors
  const buildingMap = useMemo(() => new Map(BUILDINGS.map((b) => [b.id, b])), []);
  const floorMap = useMemo(() => new Map(FLOORS.map((f) => [f.id, f])), []);

  // Derived Physical Hierarchy in Site
  const buildingsInSite = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? BUILDINGS
        : BUILDINGS.filter((b) => b.siteId === selectedSiteId),
    [selectedSiteId]
  );

  const activeBuilding = useMemo(
    () =>
      buildingsInSite.find((b) => b.id === selectedBuildingId) ??
      buildingsInSite[0],
    [buildingsInSite, selectedBuildingId]
  );

  const buildingFloors = useMemo(
    () =>
      activeBuilding
        ? FLOORS.filter((f) => f.buildingId === activeBuilding.id)
        : [],
    [activeBuilding]
  );

  const allFloorsInScope = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? FLOORS
        : FLOORS.filter((f) => f.siteId === selectedSiteId),
    [selectedSiteId]
  );

  const activeFloor = useMemo(
    () =>
      buildingFloors.find((f) => f.id === selectedFloorId) ?? buildingFloors[0],
    [buildingFloors, selectedFloorId]
  );

  const activeFloorLayout = activeFloor ? FLOOR_LAYOUTS[activeFloor.id] : undefined;

  const currentSite = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? undefined
        : SITES.find((s) => s.id === selectedSiteId),
    [selectedSiteId]
  );

  // Site-wide collections (for cross-floor search & overview)
  const siteUnits = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? PRODUCTION_UNITS
        : PRODUCTION_UNITS.filter((u) => u.siteId === selectedSiteId),
    [selectedSiteId]
  );

  const siteLines = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? PRODUCTION_LINES
        : PRODUCTION_LINES.filter((l) => l.siteId === selectedSiteId),
    [selectedSiteId]
  );

  const siteWcs = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? WORKCENTERS
        : WORKCENTERS.filter((w) => w.siteId === selectedSiteId),
    [selectedSiteId]
  );

  const siteSeats = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? liveSeats
        : liveSeats.filter((s) => s.siteId === selectedSiteId),
    [liveSeats, selectedSiteId]
  );

  const siteWorkers = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? liveWorkers
        : liveWorkers.filter((w) => w.siteId === selectedSiteId),
    [liveWorkers, selectedSiteId]
  );

  const siteMachines = useMemo(
    () =>
      selectedSiteId === 'ALL_SITES'
        ? liveMachines
        : liveMachines.filter((m) => m.siteId === selectedSiteId),
    [liveMachines, selectedSiteId]
  );

  // Units selectable in Header dropdown (synced to current physical view)
  const headerUnits: ProductionUnit[] = useMemo(() => {
    if (physicalViewMode === 'FLOOR_LAYOUT' && activeFloor) {
      const fSet = new Set(activeFloor.unitIds);
      const filtered = siteUnits.filter((u) => fSet.has(u.id));
      return filtered.length > 0 ? filtered : siteUnits;
    }
    if (physicalViewMode === 'BUILDING_OVERVIEW' && activeBuilding) {
      const bUnitIds = new Set(buildingFloors.flatMap((f) => f.unitIds));
      const filtered = siteUnits.filter((u) => bUnitIds.has(u.id));
      return filtered.length > 0 ? filtered : siteUnits;
    }
    return siteUnits;
  }, [physicalViewMode, activeFloor, activeBuilding, buildingFloors, siteUnits]);

  // Viewed-Scope Entities (Synced across KPI, Explorer, Canvas, Resource Panel)
  const scopeEntities = useMemo(() => {
    const filterByPhysical = <
      T extends { siteId: string; buildingId?: string; floorId?: string; unitId: string }
    >(
      items: T[]
    ) =>
      items.filter((item) => {
        if (selectedUnitId !== 'ALL_IN_SITE' && item.unitId !== selectedUnitId) {
          return false;
        }
        if (physicalViewMode === 'FLOOR_LAYOUT' && activeFloor) {
          return item.floorId === activeFloor.id;
        }
        if (physicalViewMode === 'BUILDING_OVERVIEW' && activeBuilding) {
          return item.buildingId === activeBuilding.id;
        }
        return true;
      });

    const allScopeLines = filterByPhysical(siteLines);
    const allScopeWcs = filterByPhysical(siteWcs);
    const allScopeSeats = filterByPhysical(siteSeats);

    const scopeSeatIdSet = new Set(allScopeSeats.map((s) => s.id));
    const scopeWcIdSet = new Set(allScopeWcs.map((w) => w.id));
    const scopeUnitIdSet = new Set(allScopeWcs.map((w) => w.unitId));

    const activeUnits = headerUnits.filter((u) =>
      selectedUnitId === 'ALL_IN_SITE'
        ? scopeUnitIdSet.size > 0
          ? scopeUnitIdSet.has(u.id)
          : true
        : u.id === selectedUnitId
    );

    const scopeWorkers = siteWorkers.filter((w) => {
      if (selectedUnitId !== 'ALL_IN_SITE' && w.unitId !== selectedUnitId) return false;
      if (physicalViewMode === 'SITE_OVERVIEW') return true;
      if (w.assignedSeatId) return scopeSeatIdSet.has(w.assignedSeatId);
      if (w.assignedWcId) return scopeWcIdSet.has(w.assignedWcId);
      return scopeUnitIdSet.has(w.unitId);
    });

    const scopeMachines = siteMachines.filter((m) => {
      if (selectedUnitId !== 'ALL_IN_SITE' && m.unitId !== selectedUnitId) return false;
      if (physicalViewMode === 'SITE_OVERVIEW') return true;
      if (m.assignedSeatId) return scopeSeatIdSet.has(m.assignedSeatId);
      if (m.eligibleWcIds.some((wcId) => scopeWcIdSet.has(wcId))) return true;
      return scopeUnitIdSet.has(m.unitId);
    });

    return {
      activeUnits,
      allScopeLines,
      allScopeWcs,
      allScopeSeats,
      scopeWorkers,
      scopeMachines,
    };
  }, [
    physicalViewMode,
    activeFloor,
    activeBuilding,
    selectedUnitId,
    siteLines,
    siteWcs,
    siteSeats,
    siteWorkers,
    siteMachines,
    headerUnits,
  ]);

  const {
    activeUnits,
    allScopeLines,
    allScopeWcs,
    allScopeSeats,
    scopeWorkers,
    scopeMachines,
  } = scopeEntities;

  // Live Bag & Seat counts per Floor (for Floor Switcher & Overviews)
  const { bagCountByFloor, seatCountByFloor } = useMemo(() => {
    const bags: Record<string, number> = {};
    const seatsMap: Record<string, number> = {};
    for (const s of liveSeats) {
      if (!s.floorId) continue;
      bags[s.floorId] = (bags[s.floorId] ?? 0) + s.bags.length;
      seatsMap[s.floorId] = (seatsMap[s.floorId] ?? 0) + 1;
    }
    return { bagCountByFloor: bags, seatCountByFloor: seatsMap };
  }, [liveSeats]);

  // Scoped Runtime Event Simulation (supports BOTH intra-floor AND cross-floor Bag Transfers)
  const activeFloorIdRef = useRef(activeFloor?.id);
  const selectedSiteIdRef = useRef(selectedSiteId);
  activeFloorIdRef.current = activeFloor?.id;
  selectedSiteIdRef.current = selectedSiteId;

  useEffect(() => {
    if (demoScenario !== 'LIVE' || !isSimulationPlaying) return;

    const timer = window.setInterval(() => {
      const currentSeats = liveSeatsRef.current;
      const currentWorkers = liveWorkersRef.current;
      const curSiteId = selectedSiteIdRef.current;
      const curFloorId = activeFloorIdRef.current;

      const siteActiveSeats = currentSeats.filter(
        (s) =>
          (curSiteId === 'ALL_SITES' || s.siteId === curSiteId) &&
          s.configStatus === 'ACTIVE'
      );
      if (siteActiveSeats.length < 2) return;

      const floorActiveSeats = curFloorId
        ? siteActiveSeats.filter((s) => s.floorId === curFloorId)
        : siteActiveSeats;

      const step = eventCursorRef.current;
      eventCursorRef.current += 1;
      const now = new Date();
      const timestampLabel = formatClockTime(now);
      const actionType = step % 4;

      // 0) BAG_TRANSFER: Alternate between Cross-Floor Transfers & Intra-Floor Transfers
      if (actionType === 0) {
        const wantCrossFloor = Math.floor(step / 4) % 2 === 0;
        const primaryPool =
          floorActiveSeats.filter((s) => s.bags.length >= 1).length > 0
            ? floorActiveSeats
            : siteActiveSeats;
        const sources = primaryPool.filter((s) => s.bags.length >= 1);
        if (sources.length === 0) return;

        const src = sources[(step * 3) % sources.length];
        let dest: Seat | undefined;

        if (wantCrossFloor) {
          const otherFloorDests = siteActiveSeats.filter(
            (s) => s.floorId && s.floorId !== src.floorId
          );
          if (otherFloorDests.length > 0) {
            dest = otherFloorDests[(step * 7 + 3) % otherFloorDests.length];
          }
        }

        if (!dest) {
          const sameFloorDests = siteActiveSeats.filter(
            (s) => s.floorId === src.floorId && s.id !== src.id && s.wcId !== src.wcId
          );
          const fallback = siteActiveSeats.filter(
            (s) => s.id !== src.id
          );
          const pool = sameFloorDests.length > 0 ? sameFloorDests : fallback;
          if (pool.length === 0) return;
          dest = pool[(step * 5 + 1) % pool.length];
        }

        const movedBag = src.bags[0];
        if (!movedBag) return;

        const updatedMovedBag = {
          ...movedBag,
          status: 'IN' as BagExecutionStatus,
          onSetupSeconds: 0,
        };

        setLiveSeats((prev) =>
          prev.map((s) => {
            if (s.id === src.id) return { ...s, bags: s.bags.slice(1) };
            if (s.id === dest.id) return { ...s, bags: [updatedMovedBag, ...s.bags] };
            return s;
          })
        );

        const srcActorId = src.overlayWorkerId ?? src.workerId;
        const dstActorId = dest.overlayWorkerId ?? dest.workerId;
        if (srcActorId || dstActorId) {
          setLiveWorkers((prev) =>
            prev.map((w) => {
              if (w.id === srcActorId && w.id !== dstActorId) {
                return { ...w, holdingBagCount: Math.max(0, w.holdingBagCount - 1) };
              }
              if (w.id === dstActorId && w.id !== srcActorId) {
                return { ...w, holdingBagCount: w.holdingBagCount + 1 };
              }
              return w;
            })
          );
        }

        const srcFloor = src.floorId ? floorMap.get(src.floorId) : undefined;
        const dstFloor = dest.floorId ? floorMap.get(dest.floorId) : undefined;
        const srcBld = src.buildingId ? buildingMap.get(src.buildingId) : undefined;
        const dstBld = dest.buildingId ? buildingMap.get(dest.buildingId) : undefined;
        const isCrossFloor = Boolean(src.floorId && dest.floorId && src.floorId !== dest.floorId);

        const fromFloorLabel = srcFloor
          ? `${srcBld ? `${srcBld.code} · ` : ''}${srcFloor.shortLabel}`
          : undefined;
        const toFloorLabel = dstFloor
          ? `${dstBld ? `${dstBld.code} · ` : ''}${dstFloor.shortLabel}`
          : undefined;

        const transferEvt: BagTransferEvent = {
          id: `tr-${now.getTime()}-${step}`,
          bagCode: movedBag.code,
          fromSeatId: src.id,
          toSeatId: dest.id,
          fromSeatCode: src.code,
          toSeatCode: dest.code,
          fromWcId: src.wcId,
          toWcId: dest.wcId,
          unitId: src.unitId,
          isCrossFloor,
          fromFloorId: src.floorId,
          toFloorId: dest.floorId,
          fromFloorCode: srcFloor?.shortLabel,
          toFloorCode: dstFloor?.shortLabel,
          fromBuildingCode: srcBld?.code,
          toBuildingCode: dstBld?.code,
          timestamp: now.getTime(),
        };
        setActiveTransfer(transferEvt);
        if (transferClearRef.current) window.clearTimeout(transferClearRef.current);
        transferClearRef.current = window.setTimeout(() => {
          setActiveTransfer(null);
        }, isCrossFloor ? 2600 : 1850);

        setArrivalPulseMap((prev) => ({ ...prev, [dest.id]: (prev[dest.id] ?? 0) + 1 }));
        setBadgePulseMap((prev) => ({
          ...prev,
          [src.id]: (prev[src.id] ?? 0) + 1,
          [dest.id]: (prev[dest.id] ?? 0) + 1,
        }));
        setUpdatePulseMap((prev) => ({
          ...prev,
          [src.id]: (prev[src.id] ?? 0) + 1,
          [dest.id]: (prev[dest.id] ?? 0) + 1,
        }));

        setActivityEvents((prev) => [
          {
            id: `act-${now.getTime()}-${step}`,
            type: 'BAG_TRANSFER',
            title: isCrossFloor
              ? `Chuyển liên tầng ${movedBag.code}`
              : `Chuyển ${movedBag.code}`,
            detail: `${src.code} → ${dest.code} (${src.bags.length - 1} / ${dest.bags.length + 1} Bag)`,
            seatId: dest.id,
            wcId: dest.wcId,
            unitId: dest.unitId,
            buildingId: dest.buildingId,
            floorId: dest.floorId,
            fromFloorLabel: isCrossFloor ? fromFloorLabel : undefined,
            toFloorLabel: isCrossFloor ? toFloorLabel : undefined,
            statusColor: '#EAB308',
            timestampLabel,
            createdAt: now.getTime(),
          },
          ...prev.slice(0, 35),
        ]);
        return;
      }

      const simPool = floorActiveSeats.length >= 2 ? floorActiveSeats : siteActiveSeats;

      // 1) STATUS_CHANGE: Verified MES status progression (IN -> SETUP -> ON -> OFF)
      if (actionType === 1) {
        const verifiedCandidates = simPool.filter((s) => {
          if (s.bags.length === 0) return false;
          const st = s.bags[0].status;
          return st === 'IN' || st === 'SETUP' || st === 'ON' || st === 'OFF';
        });
        if (verifiedCandidates.length === 0) return;
        const targetSeat = verifiedCandidates[(step * 7) % verifiedCandidates.length];
        const prevStatus = targetSeat.bags[0].status;
        const nextStatus: BagExecutionStatus =
          prevStatus === 'IN'
            ? 'SETUP'
            : prevStatus === 'SETUP'
            ? 'ON'
            : prevStatus === 'ON'
            ? 'OFF'
            : 'SETUP';

        setLiveSeats((prev) =>
          prev.map((s) => {
            if (s.id !== targetSeat.id) return s;
            return {
              ...s,
              bags: s.bags.map((b, i) => (i === 0 ? { ...b, status: nextStatus } : b)),
            };
          })
        );

        setUpdatePulseMap((prev) => ({
          ...prev,
          [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
        }));
        const nextVisual = getStatusVisualByCode(nextStatus);
        setActivityEvents((prev) => [
          {
            id: `act-${now.getTime()}-${step}`,
            type: 'STATUS_CHANGE',
            title: `Đổi trạng thái · ${targetSeat.code}`,
            detail: `${targetSeat.bags[0].code}: ${prevStatus} → ${nextStatus}`,
            seatId: targetSeat.id,
            wcId: targetSeat.wcId,
            unitId: targetSeat.unitId,
            buildingId: targetSeat.buildingId,
            floorId: targetSeat.floorId,
            statusColor: nextVisual.dotColor,
            timestampLabel,
            createdAt: now.getTime(),
          },
          ...prev.slice(0, 35),
        ]);
        return;
      }

      // 2) BAG_COUNT: Increment/decrement Bag count on Seat
      if (actionType === 2) {
        const targetSeat = simPool[(step * 11) % simPool.length];
        const canRemove = targetSeat.bags.length > 2 && step % 8 === 6;

        if (canRemove) {
          const removed = targetSeat.bags[targetSeat.bags.length - 1];
          setLiveSeats((prev) =>
            prev.map((s) =>
              s.id === targetSeat.id ? { ...s, bags: s.bags.slice(0, -1) } : s
            )
          );
          setBadgePulseMap((prev) => ({
            ...prev,
            [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
          }));
          setUpdatePulseMap((prev) => ({
            ...prev,
            [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
          }));
          setActivityEvents((prev) => [
            {
              id: `act-${now.getTime()}-${step}`,
              type: 'BAG_COUNT',
              title: `Xuất Bag · ${targetSeat.code}`,
              detail: `${removed.code} hoàn tất (-1 · còn ${targetSeat.bags.length - 1} Bag)`,
              seatId: targetSeat.id,
              wcId: targetSeat.wcId,
              unitId: targetSeat.unitId,
              buildingId: targetSeat.buildingId,
              floorId: targetSeat.floorId,
              statusColor: '#64748B',
              timestampLabel,
              createdAt: now.getTime(),
            },
            ...prev.slice(0, 35),
          ]);
        } else {
          const templateBag =
            targetSeat.bags[0] ?? simPool.find((s) => s.bags.length > 0)?.bags[0];
          if (!templateBag) return;
          const newBag = {
            ...templateBag,
            id: `bag-sim-${now.getTime()}-${step}`,
            code: `BAG-SVG-${String(90000 + (step % 9000))}`,
            status: 'IN' as BagExecutionStatus,
            onSetupSeconds: 0,
            pauseSeconds: 0,
            pendingSeconds: 0,
            childBags: [],
          };
          setLiveSeats((prev) =>
            prev.map((s) =>
              s.id === targetSeat.id ? { ...s, bags: [newBag, ...s.bags] } : s
            )
          );
          setArrivalPulseMap((prev) => ({
            ...prev,
            [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
          }));
          setBadgePulseMap((prev) => ({
            ...prev,
            [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
          }));
          setUpdatePulseMap((prev) => ({
            ...prev,
            [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
          }));
          setActivityEvents((prev) => [
            {
              id: `act-${now.getTime()}-${step}`,
              type: 'BAG_COUNT',
              title: `Nhận Bag mới · ${targetSeat.code}`,
              detail: `+1 ${newBag.code} (tổng ${targetSeat.bags.length + 1} Bag)`,
              seatId: targetSeat.id,
              wcId: targetSeat.wcId,
              unitId: targetSeat.unitId,
              buildingId: targetSeat.buildingId,
              floorId: targetSeat.floorId,
              statusColor: '#EAB308',
              timestampLabel,
              createdAt: now.getTime(),
            },
            ...prev.slice(0, 35),
          ]);
        }
        return;
      }

      // 3) RESOURCE_ASSIGN: Assign an available worker in the same Unit onto a Seat
      const unitIdsInPool = new Set(simPool.map((s) => s.unitId));
      const unitCandidateWorkers = currentWorkers.filter(
        (w) =>
          unitIdsInPool.has(w.unitId) &&
          !w.isAbsentToday &&
          w.status === 'AVAILABLE' &&
          w.assignedSeatId === null
      );
      if (unitCandidateWorkers.length === 0) return;
      const worker = unitCandidateWorkers[step % unitCandidateWorkers.length];
      const compatibleSeats = simPool.filter((s) => s.unitId === worker.unitId);
      if (compatibleSeats.length === 0) return;

      const emptyResourceSeat = compatibleSeats.find((s) =>
        s.executionMode === 'HUMAN_MACHINE' ? !s.overlayWorkerId : !s.workerId
      );
      const targetSeat = emptyResourceSeat ?? compatibleSeats[step % compatibleSeats.length];
      const previousWorkerId =
        targetSeat.executionMode === 'HUMAN_MACHINE'
          ? targetSeat.overlayWorkerId ?? null
          : targetSeat.workerId;

      if (previousWorkerId === worker.id) return;

      setLiveSeats((prev) =>
        prev.map((s) => {
          if (s.id !== targetSeat.id) return s;
          if (s.executionMode === 'HUMAN_MACHINE') {
            return { ...s, overlayWorkerId: worker.id };
          }
          return { ...s, workerId: worker.id };
        })
      );

      const targetWc = WORKCENTERS.find((w) => w.id === targetSeat.wcId);
      setLiveWorkers((prev) =>
        prev.map((w) => {
          if (w.id === worker.id) {
            return {
              ...w,
              status: 'WORKING',
              assignedSeatId: targetSeat.id,
              assignedWcId: targetSeat.wcId,
              assignedLineId: targetWc?.parentType === 'LINE' ? targetWc.parentId : null,
            };
          }
          if (previousWorkerId && w.id === previousWorkerId) {
            return {
              ...w,
              status: 'AVAILABLE',
              assignedSeatId: null,
              assignedWcId: null,
              assignedLineId: null,
            };
          }
          return w;
        })
      );

      setResourcePulseMap((prev) => ({
        ...prev,
        [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
      }));
      setUpdatePulseMap((prev) => ({
        ...prev,
        [targetSeat.id]: (prev[targetSeat.id] ?? 0) + 1,
      }));

      setActivityEvents((prev) => [
        {
          id: `act-${now.getTime()}-${step}`,
          type: 'RESOURCE_ASSIGN',
          title: `Phân bổ nhân sự · ${targetSeat.code}`,
          detail: `${worker.code} · ${worker.fullName}`,
          seatId: targetSeat.id,
          wcId: targetSeat.wcId,
          unitId: targetSeat.unitId,
          buildingId: targetSeat.buildingId,
          floorId: targetSeat.floorId,
          statusColor: '#2563EB',
          timestampLabel,
          createdAt: now.getTime(),
        },
        ...prev.slice(0, 35),
      ]);
    }, 3200);

    return () => window.clearInterval(timer);
  }, [demoScenario, isSimulationPlaying, buildingMap, floorMap]);

  // Apply Line Scope Filter (ALL | NO_LINE | lineId)
  const scopedLines = useMemo(() => {
    if (selectedLineFilter === 'ALL') return allScopeLines;
    if (selectedLineFilter === 'NO_LINE') return [];
    return allScopeLines.filter((l) => l.id === selectedLineFilter);
  }, [allScopeLines, selectedLineFilter]);

  const scopedWcs = useMemo(() => {
    if (selectedLineFilter === 'ALL') return allScopeWcs;
    if (selectedLineFilter === 'NO_LINE') {
      return allScopeWcs.filter((w) => w.parentType === 'UNIT');
    }
    return allScopeWcs.filter(
      (w) => w.parentType === 'LINE' && w.parentId === selectedLineFilter
    );
  }, [allScopeWcs, selectedLineFilter]);

  const scopedSeats = useMemo(() => {
    if (selectedLineFilter === 'ALL') return allScopeSeats;
    const wcIds = new Set(scopedWcs.map((w) => w.id));
    return allScopeSeats.filter((s) => wcIds.has(s.wcId));
  }, [allScopeSeats, scopedWcs, selectedLineFilter]);

  const canvasWidth =
    activeFloorLayout?.canvasWidth ?? activeFloor?.canvasWidth ?? 1200;
  const canvasHeight =
    activeFloorLayout?.canvasHeight ?? activeFloor?.canvasHeight ?? 700;

  const isEmptyScenario =
    demoScenario === 'EMPTY_LAYOUT' ||
    (physicalViewMode === 'FLOOR_LAYOUT' && scopedWcs.length === 0);

  // Dispatch Mode computed compatibility highlights & hints
  const selectedDispatchBags = useMemo(() => {
    const idSet = new Set(selectedDispatchBagIds);
    return pendingDispatchBags.filter((b) => idSet.has(b.id));
  }, [pendingDispatchBags, selectedDispatchBagIds]);

  const {
    dispatchHasActiveSelection,
    dispatchMatchedSeatIds,
    dispatchHintMap,
  } = useMemo(() => {
    const matched = new Set<string>();
    const hints: Record<string, string> = {};
    if (pageMode !== 'DISPATCH') {
      return {
        dispatchHasActiveSelection: false,
        dispatchMatchedSeatIds: matched,
        dispatchHintMap: hints,
      };
    }

    const wcLookup = new Map(scopedWcs.map((w) => [w.id, w]));
    const workerLookup = new Map(liveWorkers.map((w) => [w.id, w]));
    const machineLookup = new Map(liveMachines.map((m) => [m.id, m]));

    if (selectedDispatchResource) {
      const targetWorker =
        selectedDispatchResource.kind === 'WORKER'
          ? workerLookup.get(selectedDispatchResource.id)
          : undefined;
      const targetMachine =
        selectedDispatchResource.kind === 'MACHINE'
          ? machineLookup.get(selectedDispatchResource.id)
          : undefined;

      for (const s of scopedSeats) {
        const wc = wcLookup.get(s.wcId);
        const res = targetWorker
          ? evaluateWorkerAssignment({ seat: s, wc, worker: targetWorker, allSeats: liveSeats })
          : targetMachine
          ? evaluateMachineAssignment({ seat: s, wc, machine: targetMachine, allSeats: liveSeats })
          : null;
        if (res) {
          hints[s.id] = res.reason;
          if (res.eligible) matched.add(s.id);
        }
      }
      return {
        dispatchHasActiveSelection: true,
        dispatchMatchedSeatIds: matched,
        dispatchHintMap: hints,
      };
    }

    if (selectedDispatchBags.length > 0) {
      for (const s of scopedSeats) {
        const wc = wcLookup.get(s.wcId);
        const effWorkerId =
          s.executionMode === 'HUMAN_MACHINE' ? s.overlayWorkerId ?? s.workerId : s.workerId;
        const w = effWorkerId ? workerLookup.get(effWorkerId) : undefined;
        const m = s.machineId ? machineLookup.get(s.machineId) : undefined;
        const res = evaluateBagDispatchTarget({
          seat: s,
          wc,
          selectedBags: selectedDispatchBags,
          worker: w,
          machine: m,
          allSeats: liveSeats,
        });
        hints[s.id] = res.reason;
        if (res.eligible) matched.add(s.id);
      }
      return {
        dispatchHasActiveSelection: true,
        dispatchMatchedSeatIds: matched,
        dispatchHintMap: hints,
      };
    }

    return {
      dispatchHasActiveSelection: false,
      dispatchMatchedSeatIds: matched,
      dispatchHintMap: hints,
    };
  }, [
    pageMode,
    scopedSeats,
    scopedWcs,
    liveWorkers,
    liveMachines,
    liveSeats,
    selectedDispatchResource,
    selectedDispatchBags,
  ]);

  const handleConfirmBagDispatch = useCallback(
    (seatId: string, bagIds: string[]) => {
      const targetSeat = liveSeatsRef.current.find((s) => s.id === seatId);
      if (!targetSeat) return;
      const wc = WORKCENTERS.find((w) => w.id === targetSeat.wcId);
      const effWorkerId =
        targetSeat.executionMode === 'HUMAN_MACHINE'
          ? targetSeat.overlayWorkerId ?? targetSeat.workerId
          : targetSeat.workerId;
      const worker = effWorkerId
        ? liveWorkersRef.current.find((w) => w.id === effWorkerId)
        : undefined;
      const machine = targetSeat.machineId
        ? liveMachinesRef.current.find((m) => m.id === targetSeat.machineId)
        : undefined;

      const bagsToDispatch = pendingDispatchBags.filter((b) => bagIds.includes(b.id));
      const check = evaluateBagDispatchTarget({
        seat: targetSeat,
        wc,
        selectedBags: bagsToDispatch,
        worker,
        machine,
        allSeats: liveSeatsRef.current,
      });

      if (!check.eligible) {
        showDispatchNotice('error', check.reason);
        return;
      }

      const now = new Date();
      const newBagItems: BagItem[] = bagsToDispatch.map((b) => ({
        id: b.id,
        code: b.code,
        moCode: b.moCode,
        group: b.group,
        type: b.type,
        productName: b.productName,
        quantity: b.quantity,
        targetQty: b.targetQty,
        status: 'IN',
        onSetupSeconds: 0,
        pauseSeconds: 0,
        pendingSeconds: 0,
        startedBy: worker ? `${worker.code} · ${worker.fullName}` : undefined,
        childBags: [],
      }));

      setLiveSeats((prev) =>
        prev.map((s) =>
          s.id === seatId ? { ...s, bags: [...newBagItems, ...s.bags] } : s
        )
      );

      if (worker) {
        setLiveWorkers((prev) =>
          prev.map((w) =>
            w.id === worker.id
              ? { ...w, holdingBagCount: w.holdingBagCount + newBagItems.length }
              : w
          )
        );
      }

      const dispatchedSet = new Set(bagIds);
      setPendingDispatchBags((prev) => prev.filter((b) => !dispatchedSet.has(b.id)));
      setSelectedDispatchBagIds((prev) => prev.filter((id) => !dispatchedSet.has(id)));

      setArrivalPulseMap((prev) => ({ ...prev, [seatId]: (prev[seatId] ?? 0) + 1 }));
      setBadgePulseMap((prev) => ({ ...prev, [seatId]: (prev[seatId] ?? 0) + 1 }));
      setUpdatePulseMap((prev) => ({ ...prev, [seatId]: (prev[seatId] ?? 0) + 1 }));

      const totalQty = bagsToDispatch.reduce((sum, b) => sum + b.quantity, 0);
      setActivityEvents((prev) => [
        {
          id: `dsp-${now.getTime()}`,
          type: 'BAG_COUNT',
          title: `Điều phối (Demo) · ${targetSeat.code}`,
          detail: `Giao ${newBagItems.length} Bag (${totalQty} SP) → ${wc?.code ?? ''}`,
          seatId: targetSeat.id,
          wcId: targetSeat.wcId,
          unitId: targetSeat.unitId,
          buildingId: targetSeat.buildingId,
          floorId: targetSeat.floorId,
          statusColor: '#EAB308',
          timestampLabel: formatClockTime(now),
          createdAt: now.getTime(),
        },
        ...prev.slice(0, 35),
      ]);

      showDispatchNotice(
        'success',
        `Đã điều phối ${newBagItems.length} Bag (${totalQty} SP) vào ${targetSeat.code}.`
      );
    },
    [pendingDispatchBags, showDispatchNotice]
  );

  const handleConfirmAssignWorker = useCallback(
    (seatId: string, workerId: string) => {
      const targetSeat = liveSeatsRef.current.find((s) => s.id === seatId);
      const worker = liveWorkersRef.current.find((w) => w.id === workerId);
      if (!targetSeat || !worker) return;
      const wc = WORKCENTERS.find((w) => w.id === targetSeat.wcId);

      const check = evaluateWorkerAssignment({
        seat: targetSeat,
        wc,
        worker,
        allSeats: liveSeatsRef.current,
      });
      if (!check.eligible) {
        showDispatchNotice('error', check.reason);
        return;
      }

      const previousWorkerId =
        targetSeat.executionMode === 'HUMAN_MACHINE'
          ? targetSeat.overlayWorkerId ?? null
          : targetSeat.workerId;
      const oldSeatId = worker.assignedSeatId;

      setLiveSeats((prev) =>
        prev.map((s) => {
          if (s.id === seatId) {
            return s.executionMode === 'HUMAN_MACHINE'
              ? { ...s, overlayWorkerId: worker.id }
              : { ...s, workerId: worker.id };
          }
          if (oldSeatId && s.id === oldSeatId) {
            return s.executionMode === 'HUMAN_MACHINE'
              ? { ...s, overlayWorkerId: null }
              : { ...s, workerId: null };
          }
          return s;
        })
      );

      setLiveWorkers((prev) =>
        prev.map((w) => {
          if (w.id === worker.id) {
            return {
              ...w,
              status: 'WORKING',
              assignedSeatId: targetSeat.id,
              assignedWcId: targetSeat.wcId,
              assignedLineId: wc?.parentType === 'LINE' ? wc.parentId : null,
            };
          }
          if (previousWorkerId && w.id === previousWorkerId) {
            return {
              ...w,
              status: 'AVAILABLE',
              assignedSeatId: null,
              assignedWcId: null,
              assignedLineId: null,
            };
          }
          return w;
        })
      );

      setResourcePulseMap((prev) => ({ ...prev, [seatId]: (prev[seatId] ?? 0) + 1 }));
      setUpdatePulseMap((prev) => ({ ...prev, [seatId]: (prev[seatId] ?? 0) + 1 }));
      setSelectedDispatchResource(null);

      const now = new Date();
      setActivityEvents((prev) => [
        {
          id: `res-w-${now.getTime()}`,
          type: 'RESOURCE_ASSIGN',
          title:
            targetSeat.executionMode === 'HUMAN_MACHINE'
              ? `Gán Overlay · ${targetSeat.code}`
              : `Gán nhân sự (UC-05) · ${targetSeat.code}`,
          detail: `${worker.code} · ${worker.fullName}`,
          seatId: targetSeat.id,
          wcId: targetSeat.wcId,
          unitId: targetSeat.unitId,
          buildingId: targetSeat.buildingId,
          floorId: targetSeat.floorId,
          statusColor: '#2563EB',
          timestampLabel: formatClockTime(now),
          createdAt: now.getTime(),
        },
        ...prev.slice(0, 35),
      ]);

      showDispatchNotice(
        'success',
        `Đã gán ${worker.code} (${worker.fullName}) vào ${targetSeat.code}.`
      );
    },
    [showDispatchNotice]
  );

  const handleConfirmAssignMachine = useCallback(
    (seatId: string, machineId: string) => {
      const targetSeat = liveSeatsRef.current.find((s) => s.id === seatId);
      const machine = liveMachinesRef.current.find((m) => m.id === machineId);
      if (!targetSeat || !machine) return;
      const wc = WORKCENTERS.find((w) => w.id === targetSeat.wcId);

      const check = evaluateMachineAssignment({
        seat: targetSeat,
        wc,
        machine,
        allSeats: liveSeatsRef.current,
      });
      if (!check.eligible) {
        showDispatchNotice('error', check.reason);
        return;
      }

      const previousMachineId = targetSeat.machineId;
      setLiveSeats((prev) =>
        prev.map((s) => (s.id === seatId ? { ...s, machineId: machine.id } : s))
      );

      setLiveMachines((prev) =>
        prev.map((m) => {
          if (m.id === machine.id) {
            return { ...m, assignedSeatId: seatId, runtimeStatus: 'AVAILABLE' };
          }
          if (previousMachineId && m.id === previousMachineId) {
            return { ...m, assignedSeatId: null, runtimeStatus: 'AVAILABLE' };
          }
          return m;
        })
      );

      setResourcePulseMap((prev) => ({ ...prev, [seatId]: (prev[seatId] ?? 0) + 1 }));
      setUpdatePulseMap((prev) => ({ ...prev, [seatId]: (prev[seatId] ?? 0) + 1 }));
      setSelectedDispatchResource(null);

      const now = new Date();
      setActivityEvents((prev) => [
        {
          id: `res-m-${now.getTime()}`,
          type: 'RESOURCE_ASSIGN',
          title: `Gán máy 1:1 (UC-05) · ${targetSeat.code}`,
          detail: `${machine.assetCode} · ${machine.name}`,
          seatId: targetSeat.id,
          wcId: targetSeat.wcId,
          unitId: targetSeat.unitId,
          buildingId: targetSeat.buildingId,
          floorId: targetSeat.floorId,
          statusColor: '#0284C7',
          timestampLabel: formatClockTime(now),
          createdAt: now.getTime(),
        },
        ...prev.slice(0, 35),
      ]);

      showDispatchNotice(
        'success',
        `Đã gán máy ${machine.assetCode} vào ${targetSeat.code}.`
      );
    },
    [showDispatchNotice]
  );

  const handleDropOnSeat = useCallback(
    (seat: Seat, e: React.DragEvent<HTMLDivElement>) => {
      setSelectedSeatId(seat.id);
      setSelectedWcId(seat.wcId);
      setSelectedLineId(null);

      const raw = e.dataTransfer.getData('application/x-sevago-dispatch');
      if (!raw) return;
      try {
        const payload = JSON.parse(raw) as {
          kind: 'BAG' | 'WORKER' | 'MACHINE';
          bagIds?: string[];
          resourceId?: string;
        };
        if (payload.kind === 'BAG' && payload.bagIds && payload.bagIds.length > 0) {
          handleConfirmBagDispatch(seat.id, payload.bagIds);
        } else if (payload.kind === 'WORKER' && payload.resourceId) {
          handleConfirmAssignWorker(seat.id, payload.resourceId);
        } else if (payload.kind === 'MACHINE' && payload.resourceId) {
          handleConfirmAssignMachine(seat.id, payload.resourceId);
        }
      } catch {
        // Ignore malformed drag payload
      }
    },
    [handleConfirmBagDispatch, handleConfirmAssignWorker, handleConfirmAssignMachine]
  );

  // Cross-Floor Search Results (searches across ALL Buildings & Floors in active Site or all 3 Sites)
  const searchResults = useMemo(() => {
    if (demoScenario === 'EMPTY_LAYOUT' || !debouncedQuery.trim()) return [];
    return searchFactoryLayout(debouncedQuery, {
      lines: siteLines,
      workcenters: siteWcs,
      seats: siteSeats,
      workers: siteWorkers,
      machines: siteMachines,
      buildings: BUILDINGS,
      floors: FLOORS,
      floorLayouts: FLOOR_LAYOUTS,
    });
  }, [
    demoScenario,
    debouncedQuery,
    siteLines,
    siteWcs,
    siteSeats,
    siteWorkers,
    siteMachines,
  ]);

  const triggerPulse = useCallback((targetKey: string, delayMs = 0) => {
    if (pulseTimeoutRef.current) {
      window.clearTimeout(pulseTimeoutRef.current);
    }
    setPulsingTargetId(null);
    const fire = () => {
      window.requestAnimationFrame(() => {
        setPulsingTargetId(targetKey);
        pulseTimeoutRef.current = window.setTimeout(() => {
          setPulsingTargetId(null);
        }, 1600);
      });
    };
    if (delayMs > 0) {
      window.setTimeout(fire, delayMs);
    } else {
      fire();
    }
  }, []);

  // Cross-floor Search Selection -> Auto switches Building/Floor, enters FLOOR_LAYOUT, focuses & pulses
  const handleSelectSearchResult = useCallback(
    (item: SearchResultItem, index: number) => {
      const willSwitchFloor =
        physicalViewMode !== 'FLOOR_LAYOUT' ||
        (item.floorId && item.floorId !== activeFloor?.id);

      setActiveResultIndex(index);
      setHasActiveSearchHighlight(true);

      if (selectedSiteId !== 'ALL_SITES' && item.siteId !== selectedSiteId) {
        setSelectedSiteId(item.siteId);
      }
      if (item.buildingId) setSelectedBuildingId(item.buildingId);
      if (item.floorId) setSelectedFloorId(item.floorId);
      setPhysicalViewMode('FLOOR_LAYOUT');
      setSelectedUnitId('ALL_IN_SITE');
      setSelectedLineFilter('ALL');

      setFocusRequest({
        ...item.focusBox,
        floorId: item.floorId,
        targetSeatId: item.targetSeatId,
        targetWcId: item.targetWcId,
        targetLineId: item.targetLineId,
        timestamp: Date.now(),
      });

      const pulseDelay = willSwitchFloor ? 210 : 0;
      if (item.targetSeatId) {
        setSelectedSeatId(item.targetSeatId);
        setSelectedWcId(item.targetWcId ?? null);
        setSelectedLineId(null);
        triggerPulse(`seat:${item.targetSeatId}`, pulseDelay);
      } else if (item.targetWcId) {
        setSelectedSeatId(null);
        setSelectedWcId(item.targetWcId);
        setSelectedLineId(null);
        triggerPulse(`wc:${item.targetWcId}`, pulseDelay);
      } else if (item.targetLineId) {
        setSelectedSeatId(null);
        setSelectedWcId(null);
        setSelectedLineId(item.targetLineId);
        triggerPulse(`line:${item.targetLineId}`, pulseDelay);
      }
    },
    [physicalViewMode, activeFloor?.id, selectedSiteId, triggerPulse]
  );

  const handleStepSearchResult = (dir: -1 | 1) => {
    if (searchResults.length === 0) return;
    const nextIndex =
      (activeResultIndex + dir + searchResults.length) % searchResults.length;
    handleSelectSearchResult(searchResults[nextIndex], nextIndex);
  };

  const handleClearSearch = useCallback(() => {
    setRawSearchQuery('');
    setDebouncedQuery('');
    setHasActiveSearchHighlight(false);
    setActiveResultIndex(0);
    setPulsingTargetId(null);
  }, []);

  // Compute match sets for Search Highlight & Status/Mode Filters
  const {
    matchedSeatIds,
    matchedWcIds,
    matchedLineIds,
    hasActiveHighlightOrFilter,
  } = useMemo(() => {
    const hasFilter = statusFilter !== 'ALL' || modeFilter !== 'ALL';
    const hasSearch = hasActiveSearchHighlight && searchResults.length > 0;
    const active = hasFilter || hasSearch;

    const seatSet = new Set<string>();
    const wcSet = new Set<string>();
    const lineSet = new Set<string>();

    if (!active) {
      return {
        matchedSeatIds: seatSet,
        matchedWcIds: wcSet,
        matchedLineIds: lineSet,
        hasActiveHighlightOrFilter: false,
      };
    }

    const searchSeatIds = new Set<string>();
    const searchWcIds = new Set<string>();
    const searchLineIds = new Set<string>();
    if (hasSearch) {
      for (const r of searchResults) {
        if (r.targetSeatId) searchSeatIds.add(r.targetSeatId);
        else if (r.targetWcId) searchWcIds.add(r.targetWcId);
        else if (r.targetLineId) searchLineIds.add(r.targetLineId);
      }
    }

    const wcLookup = new Map(scopedWcs.map((w) => [w.id, w]));

    for (const seat of scopedSeats) {
      let matchesFilter = true;
      if (modeFilter !== 'ALL' && seat.executionMode !== modeFilter) {
        matchesFilter = false;
      }
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'EMPTY') {
          matchesFilter = matchesFilter && seat.bags.length === 0;
        } else if (statusFilter === 'UNVERIFIED') {
          const { visual, hasMixedUnverifiedRule } = getSeatStatusVisual(seat.bags);
          matchesFilter =
            matchesFilter &&
            seat.bags.length > 0 &&
            (!visual.isVerified || hasMixedUnverifiedRule);
        } else {
          matchesFilter =
            matchesFilter && seat.bags.some((b) => b.status === statusFilter);
        }
      }

      const wc = wcLookup.get(seat.wcId);
      const matchesSearch =
        !hasSearch ||
        searchSeatIds.has(seat.id) ||
        (wc ? searchWcIds.has(wc.id) : false) ||
        (wc?.parentType === 'LINE' ? searchLineIds.has(wc.parentId) : false);

      if (matchesFilter && matchesSearch) {
        seatSet.add(seat.id);
      }
    }

    if (hasSearch) {
      searchWcIds.forEach((id) => wcSet.add(id));
      searchLineIds.forEach((id) => lineSet.add(id));
    }

    return {
      matchedSeatIds: seatSet,
      matchedWcIds: wcSet,
      matchedLineIds: lineSet,
      hasActiveHighlightOrFilter: true,
    };
  }, [
    statusFilter,
    modeFilter,
    hasActiveSearchHighlight,
    searchResults,
    scopedSeats,
    scopedWcs,
  ]);

  // Scope Change Handlers
  const handleChangeSite = (siteId: string) => {
    setSelectedSiteId(siteId);
    const firstBld =
      siteId === 'ALL_SITES'
        ? BUILDINGS[0]
        : BUILDINGS.find((b) => b.siteId === siteId) ?? BUILDINGS[0];
    setSelectedBuildingId(firstBld.id);
    const firstFl = FLOORS.find((f) => f.buildingId === firstBld.id);
    if (firstFl) setSelectedFloorId(firstFl.id);
    setPhysicalViewMode(siteId === 'ALL_SITES' ? 'SITE_OVERVIEW' : 'FLOOR_LAYOUT');
    setSelectedUnitId('ALL_IN_SITE');
    setSelectedLineFilter('ALL');
    setSelectedSeatId(null);
    setSelectedWcId(null);
    setSelectedLineId(null);
    setActiveTransfer(null);
    handleClearSearch();
  };

  const handleChangeBuilding = useCallback((buildingId: string) => {
    setSelectedBuildingId(buildingId);
    const firstFl = FLOORS.find((f) => f.buildingId === buildingId);
    if (firstFl) setSelectedFloorId(firstFl.id);
    setSelectedUnitId('ALL_IN_SITE');
    setSelectedLineFilter('ALL');
    setSelectedSeatId(null);
    setSelectedWcId(null);
    setSelectedLineId(null);
    setActiveTransfer(null);
    handleClearSearch();
  }, [handleClearSearch]);

  const handleSelectFloor = useCallback(
    (floorId: string, buildingId?: string) => {
      const targetFloor = floorMap.get(floorId);
      const targetBldId = buildingId ?? targetFloor?.buildingId;
      if (targetBldId) setSelectedBuildingId(targetBldId);
      setSelectedFloorId(floorId);
      setPhysicalViewMode('FLOOR_LAYOUT');
      if (
        selectedUnitId !== 'ALL_IN_SITE' &&
        targetFloor &&
        !targetFloor.unitIds.includes(selectedUnitId)
      ) {
        setSelectedUnitId('ALL_IN_SITE');
      }
      setSelectedLineFilter('ALL');
      setSelectedSeatId(null);
      setSelectedWcId(null);
      setSelectedLineId(null);
    },
    [floorMap, selectedUnitId]
  );

  const handleChangeUnit = (unitId: string) => {
    setSelectedUnitId(unitId);
    setSelectedLineFilter('ALL');
    setSelectedSeatId(null);
    setSelectedWcId(null);
    setSelectedLineId(null);
    setActiveTransfer(null);
    handleClearSearch();

    if (unitId !== 'ALL_IN_SITE') {
      const targetFloor =
        (activeFloor && activeFloor.unitIds.includes(unitId)
          ? activeFloor
          : FLOORS.find((f) => f.unitIds.includes(unitId))) ?? activeFloor;
      if (targetFloor) {
        setSelectedBuildingId(targetFloor.buildingId);
        setSelectedFloorId(targetFloor.id);
        setPhysicalViewMode('FLOOR_LAYOUT');
      }
    }
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Stable callbacks for React.memo children
  const handleCanvasSelectSeat = useCallback((seat: Seat) => {
    setSelectedSeatId(seat.id);
    setSelectedWcId(seat.wcId);
    setSelectedLineId(null);
  }, []);

  const handleCanvasSelectWc = useCallback((wc: Workcenter) => {
    setSelectedSeatId(null);
    setSelectedWcId(wc.id);
    setSelectedLineId(null);
  }, []);

  const handleCanvasSelectLine = useCallback((line: ProductionLine) => {
    setSelectedSeatId(null);
    setSelectedWcId(null);
    setSelectedLineId(line.id);
  }, []);

  // Focus helpers for Explorer, Resource Panel & Activity Feed (auto-switch Floor if needed)
  const handleFocusSeat = useCallback(
    (seat: Seat) => {
      const wc = WORKCENTERS.find((w) => w.id === seat.wcId);
      const targetFloorId = seat.floorId ?? wc?.floorId;
      const targetBuildingId = seat.buildingId ?? wc?.buildingId;
      const willSwitch =
        physicalViewMode !== 'FLOOR_LAYOUT' ||
        (targetFloorId && targetFloorId !== activeFloor?.id);

      if (selectedSiteId !== 'ALL_SITES' && seat.siteId !== selectedSiteId) {
        setSelectedSiteId(seat.siteId);
      }
      if (targetBuildingId) setSelectedBuildingId(targetBuildingId);
      if (targetFloorId) setSelectedFloorId(targetFloorId);
      setPhysicalViewMode('FLOOR_LAYOUT');
      setSelectedLineFilter('ALL');

      setSelectedSeatId(seat.id);
      setSelectedWcId(seat.wcId);
      setSelectedLineId(null);

      if (wc && targetFloorId) {
        const wcBox = FLOOR_LAYOUTS[targetFloorId]?.wcFrames[wc.id] ?? {
          x: wc.x,
          y: wc.y,
          w: wc.w,
          h: wc.h,
        };
        setFocusRequest({
          x: wcBox.x + seat.x,
          y: wcBox.y + seat.y,
          w: 64,
          h: 64,
          floorId: targetFloorId,
          targetSeatId: seat.id,
          targetWcId: seat.wcId,
          timestamp: Date.now(),
        });
        triggerPulse(`seat:${seat.id}`, willSwitch ? 210 : 0);
      }
    },
    [physicalViewMode, activeFloor?.id, selectedSiteId, triggerPulse]
  );

  const handleFocusWc = useCallback(
    (wc: Workcenter) => {
      const targetFloorId = wc.floorId;
      const willSwitch =
        physicalViewMode !== 'FLOOR_LAYOUT' ||
        (targetFloorId && targetFloorId !== activeFloor?.id);

      if (wc.buildingId) setSelectedBuildingId(wc.buildingId);
      if (targetFloorId) setSelectedFloorId(targetFloorId);
      setPhysicalViewMode('FLOOR_LAYOUT');
      setSelectedSeatId(null);
      setSelectedWcId(wc.id);
      setSelectedLineId(null);

      const wcBox =
        (targetFloorId ? FLOOR_LAYOUTS[targetFloorId]?.wcFrames[wc.id] : undefined) ?? {
          x: wc.x,
          y: wc.y,
          w: wc.w,
          h: wc.h,
        };
      setFocusRequest({
        ...wcBox,
        floorId: targetFloorId,
        targetWcId: wc.id,
        timestamp: Date.now(),
      });
      triggerPulse(`wc:${wc.id}`, willSwitch ? 210 : 0);
    },
    [physicalViewMode, activeFloor?.id, triggerPulse]
  );

  const handleFocusLine = useCallback(
    (line: ProductionLine) => {
      const targetFloorId = line.floorId;
      const willSwitch =
        physicalViewMode !== 'FLOOR_LAYOUT' ||
        (targetFloorId && targetFloorId !== activeFloor?.id);

      if (line.buildingId) setSelectedBuildingId(line.buildingId);
      if (targetFloorId) setSelectedFloorId(targetFloorId);
      setPhysicalViewMode('FLOOR_LAYOUT');
      setSelectedSeatId(null);
      setSelectedWcId(null);
      setSelectedLineId(line.id);

      const lineBox =
        (targetFloorId ? FLOOR_LAYOUTS[targetFloorId]?.lineFrames[line.id] : undefined) ?? {
          x: line.x,
          y: line.y,
          w: line.w,
          h: line.h,
        };
      setFocusRequest({
        ...lineBox,
        floorId: targetFloorId,
        targetLineId: line.id,
        timestamp: Date.now(),
      });
      triggerPulse(`line:${line.id}`, willSwitch ? 210 : 0);
    },
    [physicalViewMode, activeFloor?.id, triggerPulse]
  );

  const handleLocateSeatById = useCallback(
    (seatId: string) => {
      const seat = liveSeatsRef.current.find((s) => s.id === seatId);
      if (!seat) return;
      setSelectedUnitId('ALL_IN_SITE');
      handleFocusSeat(seat);
    },
    [handleFocusSeat]
  );

  const handleFocusActivityEvent = useCallback(
    (ev: RuntimeActivityEvent) => {
      if (ev.seatId) {
        handleLocateSeatById(ev.seatId);
        return;
      }
      if (ev.wcId) {
        const wc = WORKCENTERS.find((w) => w.id === ev.wcId);
        if (wc) handleFocusWc(wc);
      }
    },
    [handleLocateSeatById, handleFocusWc]
  );

  const handleJumpToTransferDest = useCallback(
    (transfer: BagTransferEvent) => {
      handleLocateSeatById(transfer.toSeatId);
    },
    [handleLocateSeatById]
  );

  // Detail Panel resolution across active floors/units
  const selectedSeat = useMemo(
    () =>
      selectedSeatId && !isEmptyScenario
        ? liveSeats.find((s) => s.id === selectedSeatId) ?? null
        : null,
    [selectedSeatId, liveSeats, isEmptyScenario]
  );

  const detailWc = useMemo(() => {
    if (selectedSeat) return WORKCENTERS.find((w) => w.id === selectedSeat.wcId);
    if (selectedWcId && !isEmptyScenario) return WORKCENTERS.find((w) => w.id === selectedWcId);
    return undefined;
  }, [selectedSeat, selectedWcId, isEmptyScenario]);

  const detailLine = useMemo(() => {
    if (detailWc && detailWc.parentType === 'LINE') {
      return PRODUCTION_LINES.find((l) => l.id === detailWc.parentId);
    }
    if (selectedLineId && !isEmptyScenario) {
      return PRODUCTION_LINES.find((l) => l.id === selectedLineId);
    }
    return undefined;
  }, [detailWc, selectedLineId, isEmptyScenario]);

  const detailUnit = useMemo(() => {
    const unitId = selectedSeat?.unitId ?? detailWc?.unitId ?? detailLine?.unitId;
    return unitId ? PRODUCTION_UNITS.find((u) => u.id === unitId) : activeUnits[0];
  }, [selectedSeat, detailWc, detailLine, activeUnits]);

  const detailSite = useMemo(() => {
    const siteId = detailUnit?.siteId ?? selectedSiteId;
    return SITES.find((s) => s.id === siteId);
  }, [detailUnit, selectedSiteId]);

  const detailBuilding = useMemo(() => {
    const bId = selectedSeat?.buildingId ?? detailWc?.buildingId ?? detailLine?.buildingId;
    return bId ? buildingMap.get(bId) : activeBuilding;
  }, [selectedSeat, detailWc, detailLine, buildingMap, activeBuilding]);

  const detailFloor = useMemo(() => {
    const fId = selectedSeat?.floorId ?? detailWc?.floorId ?? detailLine?.floorId;
    return fId ? floorMap.get(fId) : activeFloor;
  }, [selectedSeat, detailWc, detailLine, floorMap, activeFloor]);

  const detailWorker = useMemo(() => {
    if (!selectedSeat) return undefined;
    const wId =
      selectedSeat.executionMode === 'HUMAN_MACHINE'
        ? selectedSeat.overlayWorkerId ?? selectedSeat.workerId
        : selectedSeat.workerId;
    return wId ? liveWorkers.find((w) => w.id === wId) : undefined;
  }, [selectedSeat, liveWorkers]);

  const detailMachine = useMemo(() => {
    if (!selectedSeat?.machineId) return undefined;
    return liveMachines.find((m) => m.id === selectedSeat.machineId);
  }, [selectedSeat, liveMachines]);

  const siteDisplayName =
    selectedSiteId === 'ALL_SITES'
      ? 'Tất cả Site SEVAGO (3 Site)'
      : currentSite?.name ?? '';

  const physicalScopeLabel = useMemo(() => {
    if (physicalViewMode === 'SITE_OVERVIEW') {
      return selectedSiteId === 'ALL_SITES'
        ? 'Tổng quan Toàn hệ thống (4 Tòa nhà · 11 Tầng)'
        : `Tổng quan Site (${buildingsInSite.length} Tòa nhà)`;
    }
    if (physicalViewMode === 'BUILDING_OVERVIEW' && activeBuilding) {
      return `${activeBuilding.code} · ${activeBuilding.name} (${buildingFloors.length} tầng)`;
    }
    if (activeBuilding && activeFloor) {
      return `${activeBuilding.code} · ${activeFloor.shortLabel} (${activeFloor.name})`;
    }
    return undefined;
  }, [
    physicalViewMode,
    selectedSiteId,
    buildingsInSite.length,
    activeBuilding,
    buildingFloors.length,
    activeFloor,
  ]);

  const unitDisplayName =
    selectedUnitId === 'ALL_IN_SITE'
      ? physicalViewMode === 'FLOOR_LAYOUT' && activeFloor
        ? `${activeBuilding?.code} · ${activeFloor.shortLabel}`
        : `${activeUnits.length} Phân xưởng`
      : activeUnits[0]?.name ?? '';

  const handleSelectNavId = useCallback((navId: string) => {
    if (navId !== 'mes-layout' && navId !== 'mes-layout-2') return;
    setActiveLayoutPage(navId);
    setIsObjectLibraryOpen(false);
    if (navId === 'mes-layout-2') {
      setExplorerOpen(false);
      setSelectedSeatId(null);
      setSelectedWcId(null);
      setSelectedLineId(null);
    } else {
      setExplorerOpen(true);
    }
  }, []);

  return (
    <MasterLayout
      siteName={siteDisplayName}
      unitName={unitDisplayName}
      isFullscreen={isFullscreen}
      activeNavId={activeLayoutPage}
      onSelectNavId={handleSelectNavId}
    >
      {activeLayoutPage === 'mes-layout-2' ? (
        <FactoryV2Page
          sites={SITES}
          buildingsInSite={buildingsInSite}
          buildingFloors={buildingFloors}
          allFloorsInScope={allFloorsInScope}
          floorLayouts={FLOOR_LAYOUTS}
          activeBuilding={activeBuilding}
          activeFloor={activeFloor}
          activeFloorLayout={activeFloorLayout}
          headerUnits={headerUnits}
          siteUnits={siteUnits}
          activeUnits={activeUnits}
          allScopeLines={allScopeLines}
          siteLines={siteLines}
          scopedLines={scopedLines}
          siteWcs={siteWcs}
          allScopeWcs={allScopeWcs}
          scopedWcs={scopedWcs}
          liveSeats={liveSeats}
          allScopeSeats={allScopeSeats}
          siteSeats={siteSeats}
          scopedSeats={scopedSeats}
          siteWorkers={siteWorkers}
          scopeWorkers={scopeWorkers}
          siteMachines={siteMachines}
          scopeMachines={scopeMachines}
          bagCountByFloor={bagCountByFloor}
          seatCountByFloor={seatCountByFloor}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          selectedSiteId={selectedSiteId}
          selectedUnitId={selectedUnitId}
          selectedLineFilter={selectedLineFilter}
          physicalViewMode={physicalViewMode}
          pageMode={pageMode}
          displayMode={displayMode}
          demoScenario={demoScenario}
          isFullscreen={isFullscreen}
          explorerOpen={explorerOpen}
          resourcePanelOpen={resourcePanelOpen}
          isObjectLibraryOpen={isObjectLibraryOpen}
          isSimulationPlaying={isSimulationPlaying}
          animationsPaused={animationsPaused}
          prefersReducedMotion={prefersReducedMotion}
          motionEnabled={motionEnabled}
          isEmptyScenario={isEmptyScenario}
          siteDisplayName={siteDisplayName}
          physicalScopeLabel={physicalScopeLabel}
          selectedSeatId={selectedSeatId}
          selectedWcId={selectedWcId}
          selectedLineId={selectedLineId}
          selectedSeat={selectedSeat}
          detailSite={detailSite}
          detailBuilding={detailBuilding}
          detailFloor={detailFloor}
          detailUnit={detailUnit}
          detailLine={detailLine}
          detailWc={detailWc}
          detailWorker={detailWorker}
          detailMachine={detailMachine}
          rawSearchQuery={rawSearchQuery}
          searchResults={searchResults}
          activeResultIndex={activeResultIndex}
          hasActiveSearchHighlight={hasActiveSearchHighlight}
          statusFilter={statusFilter}
          modeFilter={modeFilter}
          matchedSeatIds={matchedSeatIds}
          matchedWcIds={matchedWcIds}
          matchedLineIds={matchedLineIds}
          pulsingTargetId={pulsingTargetId}
          hasActiveHighlightOrFilter={hasActiveHighlightOrFilter}
          focusRequest={focusRequest}
          activeTransfer={activeTransfer}
          arrivalPulseMap={arrivalPulseMap}
          updatePulseMap={updatePulseMap}
          badgePulseMap={badgePulseMap}
          resourcePulseMap={resourcePulseMap}
          activityEvents={activityEvents}
          pendingDispatchBags={pendingDispatchBags}
          selectedDispatchBagIds={selectedDispatchBagIds}
          selectedDispatchBags={selectedDispatchBags}
          selectedDispatchResource={selectedDispatchResource}
          dispatchNotice={dispatchNotice}
          dispatchHasActiveSelection={dispatchHasActiveSelection}
          dispatchMatchedSeatIds={dispatchMatchedSeatIds}
          dispatchHintMap={dispatchHintMap}
          onChangeSite={handleChangeSite}
          onChangeBuilding={handleChangeBuilding}
          onSelectFloor={handleSelectFloor}
          onChangePhysicalViewMode={setPhysicalViewMode}
          onChangeUnit={handleChangeUnit}
          onChangeLineFilter={(val) => {
            setSelectedLineFilter(val);
            setSelectedSeatId(null);
            setSelectedWcId(null);
            setSelectedLineId(null);
            setActiveTransfer(null);
          }}
          onChangePageMode={(mode) => {
            setIsObjectLibraryOpen(false);
            setPageMode(mode);
          }}
          onChangeDisplayMode={setDisplayMode}
          onChangeDemoScenario={(scenario) => {
            setDemoScenario(scenario);
            if (scenario !== 'LIVE') setActiveTransfer(null);
          }}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleExplorer={() => setExplorerOpen((v) => !v)}
          onToggleResourcePanel={() => setResourcePanelOpen((v) => !v)}
          onToggleObjectLibrary={() => setIsObjectLibraryOpen((v) => !v)}
          onCloseObjectLibrary={() => setIsObjectLibraryOpen(false)}
          onToggleSimulation={() => setIsSimulationPlaying((v) => !v)}
          onToggleAnimationsPaused={() => setAnimationsPaused((v) => !v)}
          onQueryChange={setRawSearchQuery}
          onSelectSearchResult={handleSelectSearchResult}
          onStepSearchResult={handleStepSearchResult}
          onClearSearch={handleClearSearch}
          onChangeStatusFilter={setStatusFilter}
          onChangeModeFilter={setModeFilter}
          onResetAllFilters={() => {
            setSelectedUnitId('ALL_IN_SITE');
            setSelectedLineFilter('ALL');
            setStatusFilter('ALL');
            setModeFilter('ALL');
            handleClearSearch();
          }}
          onFocusLine={handleFocusLine}
          onFocusWorkcenter={handleFocusWc}
          onFocusSeat={handleFocusSeat}
          onLocateSeatById={handleLocateSeatById}
          onSelectSeat={handleCanvasSelectSeat}
          onSelectWc={handleCanvasSelectWc}
          onSelectLine={handleCanvasSelectLine}
          onClearSelection={() => {
            setSelectedSeatId(null);
            setSelectedWcId(null);
            setSelectedLineId(null);
          }}
          onSelectTargetSeatDispatch={(seat) => {
            setSelectedSeatId(seat.id);
            setSelectedWcId(seat.wcId);
            setSelectedLineId(null);
            handleFocusSeat(seat);
          }}
          onFocusActivityEvent={handleFocusActivityEvent}
          onJumpToTransferDest={handleJumpToTransferDest}
          onResetEmptyFilter={() => {
            setDemoScenario('LIVE');
            setSelectedSiteId(SITES[0].id);
            setSelectedBuildingId(BUILDINGS[0].id);
            setSelectedFloorId(FLOORS[0].id);
            setPhysicalViewMode('FLOOR_LAYOUT');
            setSelectedUnitId('ALL_IN_SITE');
            setSelectedLineFilter('ALL');
          }}
          onToggleDispatchBag={(bagId) => {
            setSelectedDispatchResource(null);
            setSelectedDispatchBagIds((prev) =>
              prev.includes(bagId)
                ? prev.filter((id) => id !== bagId)
                : [...prev, bagId]
            );
          }}
          onSetSelectedDispatchBagIds={(ids) => {
            setSelectedDispatchResource(null);
            setSelectedDispatchBagIds(ids);
          }}
          onSelectResourceForAssign={(res) => {
            setSelectedDispatchResource(res);
            if (res) setSelectedDispatchBagIds([]);
          }}
          onClearDispatchSelection={() => {
            setSelectedDispatchBagIds([]);
            setSelectedDispatchResource(null);
          }}
          onDropOnSeat={handleDropOnSeat}
          onConfirmBagDispatch={handleConfirmBagDispatch}
          onConfirmAssignWorker={handleConfirmAssignWorker}
          onConfirmAssignMachine={handleConfirmAssignMachine}
        />
      ) : (
        <>
          {/* Page Header */}
      <FactoryHeader
        sites={SITES}
        buildings={buildingsInSite}
        units={headerUnits}
        lines={allScopeLines}
        selectedSiteId={selectedSiteId}
        selectedBuildingId={activeBuilding?.id ?? ''}
        physicalViewMode={physicalViewMode}
        selectedUnitId={selectedUnitId}
        selectedLineFilter={selectedLineFilter}
        pageMode={pageMode}
        demoScenario={demoScenario}
        isFullscreen={isFullscreen}
        explorerOpen={explorerOpen}
        resourcePanelOpen={resourcePanelOpen}
        isSimulationPlaying={isSimulationPlaying}
        animationsPaused={animationsPaused}
        prefersReducedMotion={prefersReducedMotion}
        onChangeSite={handleChangeSite}
        onChangeBuilding={handleChangeBuilding}
        onChangePhysicalViewMode={setPhysicalViewMode}
        onChangeUnit={handleChangeUnit}
        onChangeLineFilter={(val) => {
          setSelectedLineFilter(val);
          setSelectedSeatId(null);
          setSelectedWcId(null);
          setSelectedLineId(null);
          setActiveTransfer(null);
        }}
        onChangePageMode={(mode) => {
          setIsObjectLibraryOpen(false);
          setPageMode(mode);
        }}
        onChangeDemoScenario={(scenario) => {
          setDemoScenario(scenario);
          if (scenario !== 'LIVE') setActiveTransfer(null);
        }}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleExplorer={() => setExplorerOpen((v) => !v)}
        onToggleResourcePanel={() => setResourcePanelOpen((v) => !v)}
        onToggleSimulation={() => setIsSimulationPlaying((v) => !v)}
        onToggleAnimationsPaused={() => setAnimationsPaused((v) => !v)}
        isObjectLibraryOpen={isObjectLibraryOpen}
        onToggleObjectLibrary={() => setIsObjectLibraryOpen((v) => !v)}
      />

      {isObjectLibraryOpen ? (
        <ObjectLibraryPlayground onExit={() => setIsObjectLibraryOpen(false)} />
      ) : pageMode === 'BUILDER' ? (
        <BuilderPreviewMode
          buildings={buildingsInSite}
          floors={allFloorsInScope}
          floorLayouts={FLOOR_LAYOUTS}
          units={siteUnits}
          lines={siteLines}
          workcenters={siteWcs}
          seats={siteSeats}
          selectedBuildingId={activeBuilding?.id ?? buildingsInSite[0]?.id ?? ''}
          selectedFloorId={activeFloor?.id ?? allFloorsInScope[0]?.id ?? ''}
          onSwitchToMonitor={() => setPageMode('MONITOR')}
        />
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* KPI Overview synced to viewed scope (Site / Building / Floor) */}
          <KpiOverviewBar
            lines={scopedLines}
            workcenters={scopedWcs}
            seats={scopedSeats}
            workers={scopeWorkers}
            machines={scopeMachines}
            isEmptyScenario={demoScenario === 'EMPTY_LAYOUT' || scopedWcs.length === 0}
            motionEnabled={motionEnabled}
          />

          {/* Cross-floor Search & Filter Bar */}
          <SearchToolbar
            query={rawSearchQuery}
            onQueryChange={setRawSearchQuery}
            results={searchResults}
            activeResultIndex={activeResultIndex}
            hasActiveSearchHighlight={hasActiveSearchHighlight}
            onSelectResult={handleSelectSearchResult}
            onStepResult={handleStepSearchResult}
            onClearSearch={handleClearSearch}
            statusFilter={statusFilter}
            onChangeStatusFilter={setStatusFilter}
            modeFilter={modeFilter}
            onChangeModeFilter={setModeFilter}
          />

          {/* Main 3-Column Monitor / Dispatch Area */}
          <div className="flex-1 flex min-h-0 overflow-hidden relative">
            {dispatchNotice && pageMode === 'DISPATCH' && (
              <div
                role="status"
                className={`absolute top-3 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-md border shadow-md text-xs font-medium flex items-center gap-2 ${
                  dispatchNotice.kind === 'success'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-red-50 border-red-300 text-red-900'
                }`}
              >
                <span>{dispatchNotice.text}</span>
              </div>
            )}

            {pageMode === 'DISPATCH' ? (
              <DispatchBagQueuePanel
                pendingBags={pendingDispatchBags}
                selectedBagIds={selectedDispatchBagIds}
                workcentersInScope={scopedWcs}
                availableWorkers={siteWorkers}
                availableMachines={siteMachines}
                selectedResourceDrag={selectedDispatchResource}
                onToggleBag={(bagId) => {
                  setSelectedDispatchResource(null);
                  setSelectedDispatchBagIds((prev) =>
                    prev.includes(bagId)
                      ? prev.filter((id) => id !== bagId)
                      : [...prev, bagId]
                  );
                }}
                onSetSelectedBagIds={(ids) => {
                  setSelectedDispatchResource(null);
                  setSelectedDispatchBagIds(ids);
                }}
                onSelectResourceForAssign={(res) => {
                  setSelectedDispatchResource(res);
                  if (res) setSelectedDispatchBagIds([]);
                }}
              />
            ) : (
              explorerOpen && (
                <LayoutExplorer
                  siteLabel={siteDisplayName}
                  physicalScopeLabel={physicalScopeLabel}
                  units={activeUnits}
                  lines={scopedLines}
                  workcenters={scopedWcs}
                  seats={scopedSeats}
                  selectedLineId={selectedLineId}
                  selectedWcId={selectedWcId}
                  selectedSeatId={selectedSeatId}
                  isEmptyScenario={isEmptyScenario}
                  onFocusLine={handleFocusLine}
                  onFocusWorkcenter={handleFocusWc}
                  onFocusSeat={handleFocusSeat}
                />
              )
            )}

            <FactoryCanvas2D
              physicalViewMode={physicalViewMode}
              sites={SITES}
              buildings={buildingsInSite}
              buildingFloors={buildingFloors}
              allFloorsInScope={allFloorsInScope}
              floorLayouts={FLOOR_LAYOUTS}
              activeBuilding={activeBuilding}
              activeFloor={activeFloor}
              activeFloorLayout={activeFloorLayout}
              unitsInScope={siteUnits}
              allScopeWorkcenters={siteWcs}
              allScopeSeats={siteSeats}
              bagCountByFloor={bagCountByFloor}
              seatCountByFloor={seatCountByFloor}
              canvasWidth={canvasWidth}
              canvasHeight={canvasHeight}
              lines={scopedLines}
              workcenters={scopedWcs}
              seats={scopedSeats}
              workers={siteWorkers}
              machines={siteMachines}
              displayMode={displayMode}
              onChangeDisplayMode={setDisplayMode}
              onChangePhysicalViewMode={setPhysicalViewMode}
              motionEnabled={motionEnabled}
              isSimulationPlaying={demoScenario === 'LIVE' && isSimulationPlaying}
              selectedSeatId={selectedSeatId}
              selectedWcId={selectedWcId}
              selectedLineId={selectedLineId}
              matchedSeatIds={matchedSeatIds}
              matchedWcIds={matchedWcIds}
              matchedLineIds={matchedLineIds}
              pulsingTargetId={pulsingTargetId}
              hasActiveHighlightOrFilter={hasActiveHighlightOrFilter}
              focusRequest={focusRequest}
              demoScenario={demoScenario}
              activeTransfer={activeTransfer}
              arrivalPulseMap={arrivalPulseMap}
              updatePulseMap={updatePulseMap}
              badgePulseMap={badgePulseMap}
              resourcePulseMap={resourcePulseMap}
              activityEvents={activityEvents}
              isDispatchMode={pageMode === 'DISPATCH'}
              dispatchHasActiveSelection={dispatchHasActiveSelection}
              dispatchMatchedSeatIds={dispatchMatchedSeatIds}
              dispatchHintMap={dispatchHintMap}
              onDropOnSeat={handleDropOnSeat}
              onSelectSeat={handleCanvasSelectSeat}
              onSelectWc={handleCanvasSelectWc}
              onSelectLine={handleCanvasSelectLine}
              onSelectBuildingOverview={() => setPhysicalViewMode('BUILDING_OVERVIEW')}
              onSelectBuilding={handleChangeBuilding}
              onSelectFloor={handleSelectFloor}
              onFocusActivityEvent={handleFocusActivityEvent}
              onJumpToTransferDest={handleJumpToTransferDest}
              onReconnectDemo={() => setDemoScenario('LIVE')}
              onResetEmptyFilter={() => {
                setDemoScenario('LIVE');
                setSelectedSiteId(SITES[0].id);
                setSelectedBuildingId(BUILDINGS[0].id);
                setSelectedFloorId(FLOORS[0].id);
                setPhysicalViewMode('FLOOR_LAYOUT');
                setSelectedUnitId('ALL_IN_SITE');
                setSelectedLineFilter('ALL');
              }}
            />

            {pageMode === 'DISPATCH' ? (
              <DispatchTargetPanel
                selectedSeat={selectedSeat}
                selectedSeatWc={detailWc}
                selectedSeatWorker={detailWorker}
                selectedSeatMachine={detailMachine}
                selectedBags={selectedDispatchBags}
                allSeats={liveSeats}
                scopedSeats={scopedSeats}
                workcenters={scopedWcs}
                workers={siteWorkers}
                machines={siteMachines}
                selectedResourceFromQueue={selectedDispatchResource}
                onSelectTargetSeat={(seat) => {
                  setSelectedSeatId(seat.id);
                  setSelectedWcId(seat.wcId);
                  setSelectedLineId(null);
                  handleFocusSeat(seat);
                }}
                onConfirmBagDispatch={handleConfirmBagDispatch}
                onConfirmAssignWorker={handleConfirmAssignWorker}
                onConfirmAssignMachine={handleConfirmAssignMachine}
                onClearTarget={() => {
                  setSelectedSeatId(null);
                  setSelectedWcId(null);
                }}
              />
            ) : (
              /* Detail Panel Slide-In / Slide-Out in Monitor Mode */
              <AnimatePresence>
                {(selectedSeat || detailWc || detailLine) && !isEmptyScenario && (
                  <motion.div
                    key="detail-panel-slide"
                    initial={motionEnabled ? { x: 28, opacity: 0 } : false}
                    animate={{ x: 0, opacity: 1 }}
                    exit={motionEnabled ? { x: 28, opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: motionEnabled ? 0.2 : 0, ease: [0.16, 1, 0.3, 1] }}
                    className="flex shrink-0 h-full overflow-hidden"
                  >
                    <DetailPanel
                      site={detailSite}
                      building={detailBuilding}
                      floor={detailFloor}
                      unit={detailUnit}
                      line={detailLine}
                      workcenter={detailWc}
                      seat={selectedSeat}
                      worker={detailWorker}
                      machine={detailMachine}
                      allSeatsInScope={
                        detailLine && !selectedSeat && !detailWc
                          ? allScopeSeats.filter((s) => {
                              const w = WORKCENTERS.find((wc) => wc.id === s.wcId);
                              return w?.parentType === 'LINE' && w.parentId === detailLine.id;
                            })
                          : scopedSeats
                      }
                      motionEnabled={motionEnabled}
                      onClose={() => {
                        setSelectedSeatId(null);
                        setSelectedWcId(null);
                        setSelectedLineId(null);
                      }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>

          {/* Toggleable Bottom Resource Panel (5 Lists synced to viewed scope) */}
          {resourcePanelOpen && (
            <ResourcePanel
              lines={allScopeLines}
              workcenters={allScopeWcs}
              seats={allScopeSeats}
              workers={scopeWorkers}
              machines={scopeMachines}
              isEmptyScenario={demoScenario === 'EMPTY_LAYOUT'}
              onLocateSeat={handleLocateSeatById}
              onClose={() => setResourcePanelOpen(false)}
            />
          )}
        </div>
      )}
        </>
      )}
    </MasterLayout>
  );
}
