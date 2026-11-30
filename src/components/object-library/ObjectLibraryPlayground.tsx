import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Grid,
  Layers,
  RotateCw,
  Square,
  ZoomIn,
} from 'lucide-react';
import {
  AssemblyBenchObject,
  BagCounterObject,
  BagStorageRackObject,
  CabinetObject,
  CastingMachineObject,
  ColumnObject,
  DoorObject,
  DoubleWorkbenchObject,
  ElevatorObject,
  EmptySeatObject,
  LaserMachineObject,
  MachineMarkerObject,
  OBJECT_CATALOG,
  ObjectCatalogItem,
  ObjectInteractiveState,
  ObjectLayerCategory,
  PolishingMachineObject,
  PUKMachineObject,
  SingleWorkbenchObject,
  StairsObject,
  StatusMarkerObject,
  SupervisorDeskObject,
  TransferBagObject,
  WalkwayObject,
  WallObject,
  WashBasinObject,
  WorkerAvatarObject,
  WorkerRuntimeOverlayObject,
  ZoneObject,
} from './index';
import {
  DEFAULT_PLAYGROUND_SAMPLE,
  MES_PREVIEW_STATUSES,
  PlaygroundSampleConfig,
} from './playgroundSamples';

type PlaygroundTab = 'ALL' | ObjectLayerCategory | 'WORKCENTER';
type AvatarDemoMode = 'PHOTO' | 'INITIALS' | 'BROKEN_URL';
type WorkcenterPreset = 'LASER_PUK' | 'SETTING_BENCH' | 'POLISH_CAST';

const ALL_STATES: { id: ObjectInteractiveState; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'hover', label: 'Hover' },
  { id: 'selected', label: 'Selected' },
  { id: 'empty', label: 'Empty' },
  { id: 'active', label: 'Active' },
  { id: 'disabled', label: 'Disabled' },
];

const SCALE_PRESETS = [0.75, 1, 1.25, 1.5, 2];
const ROTATION_PRESETS = [0, 90, 180, 270];

interface ObjectLibraryPlaygroundProps {
  onExit: () => void;
}

function renderCatalogObject(params: {
  id: string;
  state: ObjectInteractiveState;
  scale: number;
  rotation: number;
  width?: number;
  height?: number;
  sample: PlaygroundSampleConfig;
  avatarMode: AvatarDemoMode;
}) {
  const { id, state, scale, rotation, width, height, sample, avatarMode } = params;
  const resolvedAvatar =
    avatarMode === 'PHOTO'
      ? sample.workerPhotoA
      : avatarMode === 'BROKEN_URL'
      ? '/invalid-avatar-path-fallback-test.jpg'
      : null;
  const resolvedOverlayAvatar =
    avatarMode === 'PHOTO'
      ? sample.workerPhotoB
      : avatarMode === 'BROKEN_URL'
      ? '/invalid-overlay-fallback-test.jpg'
      : null;

  const common = { state, scale, rotation, width, height };

  switch (id) {
    // Physical
    case 'wall':
      return <WallObject {...common} />;
    case 'door':
      return <DoorObject {...common} />;
    case 'column':
      return <ColumnObject {...common} />;
    case 'stairs':
      return <StairsObject {...common} />;
    case 'elevator':
      return <ElevatorObject {...common} label="LIFT" />;
    case 'wash-basin':
      return <WashBasinObject {...common} />;
    case 'cabinet':
      return <CabinetObject {...common} />;
    case 'walkway':
      return <WalkwayObject {...common} />;
    case 'zone':
      return <ZoneObject {...common} zoneLabel="Zone A" />;

    // Production
    case 'single-workbench':
      return <SingleWorkbenchObject {...common} label="WB-01" />;
    case 'double-workbench':
      return <DoubleWorkbenchObject {...common} label="WB-02" />;
    case 'assembly-bench':
      return <AssemblyBenchObject {...common} label="Assembly" />;
    case 'laser-machine':
      return <LaserMachineObject {...common} machineCode={sample.sampleMachineCode} />;
    case 'puk-machine':
      return <PUKMachineObject {...common} machineCode="PUK-02" />;
    case 'polishing-machine':
      return <PolishingMachineObject {...common} machineCode="POL-01" />;
    case 'casting-machine':
      return <CastingMachineObject {...common} machineCode="CST-01" />;
    case 'supervisor-desk':
      return <SupervisorDeskObject {...common} label="Lead" />;
    case 'bag-storage-rack':
      return <BagStorageRackObject {...common} />;

    // Runtime
    case 'worker-avatar':
      return (
        <WorkerAvatarObject
          {...common}
          avatarUrl={resolvedAvatar}
          fullName={sample.sampleWorkerName}
          workerCode={sample.sampleWorkerCode}
          accentColor={sample.sampleStatusColor}
        />
      );
    case 'machine-marker':
      return (
        <MachineMarkerObject
          {...common}
          machineCode={sample.sampleMachineCode}
          statusColor={sample.sampleStatusColor}
        />
      );
    case 'empty-seat':
      return <EmptySeatObject {...common} slotLabel="EMPTY" />;
    case 'bag-counter':
      return (
        <BagCounterObject
          {...common}
          count={sample.sampleBagQty}
          accentColor={sample.sampleStatusColor}
        />
      );
    case 'status-marker':
      return (
        <StatusMarkerObject
          {...common}
          statusCode={sample.sampleStatusCode}
          statusColor={sample.sampleStatusColor}
        />
      );
    case 'worker-runtime-overlay':
      return (
        <WorkerRuntimeOverlayObject
          {...common}
          avatarUrl={resolvedOverlayAvatar}
          fullName={sample.sampleOverlayWorkerName}
          workerCode={sample.sampleOverlayWorkerCode}
          statusColor={sample.sampleStatusColor}
        />
      );
    case 'transfer-bag':
      return (
        <TransferBagObject
          {...common}
          bagCode={sample.sampleBagCode}
          quantity={sample.sampleBagQty}
          accentColor="#EAB308"
        />
      );
    default:
      return null;
  }
}

export const ObjectLibraryPlayground: React.FC<ObjectLibraryPlaygroundProps> = ({
  onExit,
}) => {
  const [activeTab, setActiveTab] = useState<PlaygroundTab>('ALL');
  const [globalState, setGlobalState] = useState<ObjectInteractiveState>('default');
  const [globalScale, setGlobalScale] = useState<number>(1);
  const [globalRotation, setGlobalRotation] = useState<number>(0);
  const [showBlueprintGrid, setShowBlueprintGrid] = useState<boolean>(true);
  const [avatarMode, setAvatarMode] = useState<AvatarDemoMode>('PHOTO');

  // Sample fixture controls for Runtime Objects (editable in Inspector, never hardcoded inside components)
  const [sample, setSample] = useState<PlaygroundSampleConfig>(DEFAULT_PLAYGROUND_SAMPLE);

  // Selected object for detailed 6-state matrix & custom size/rotation inspection
  const [selectedObjectId, setSelectedObjectId] = useState<string>('worker-avatar');
  const [customWidth, setCustomWidth] = useState<number | null>(null);
  const [customHeight, setCustomHeight] = useState<number | null>(null);
  const [inspectorScale, setInspectorScale] = useState<number>(1.25);
  const [inspectorRotation, setInspectorRotation] = useState<number>(0);

  // Workcenter Composition Preview state
  const [wcPreset, setWcPreset] = useState<WorkcenterPreset>('LASER_PUK');
  const [showPhysicalLayer, setShowPhysicalLayer] = useState(true);
  const [showProductionLayer, setShowProductionLayer] = useState(true);
  const [showRuntimeLayer, setShowRuntimeLayer] = useState(true);
  const [wcZoom, setWcZoom] = useState(1.15);
  const [wcRuntimeState, setWcRuntimeState] = useState<ObjectInteractiveState>('active');
  const [wcStatusIdx, setWcStatusIdx] = useState(0);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot-1');

  const selectedCatalogItem: ObjectCatalogItem = useMemo(
    () =>
      OBJECT_CATALOG.find((item) => item.id === selectedObjectId) ?? OBJECT_CATALOG[0],
    [selectedObjectId]
  );

  const groupedCatalog = useMemo(() => {
    const groups: {
      layer: ObjectLayerCategory;
      title: string;
      subtitle: string;
      items: ObjectCatalogItem[];
    }[] = [
      {
        layer: 'PHYSICAL',
        title: 'Physical Objects',
        subtitle: 'Lớp nền kiến trúc mặt bằng · nét mảnh, màu trung tính',
        items: OBJECT_CATALOG.filter((o) => o.layer === 'PHYSICAL'),
      },
      {
        layer: 'PRODUCTION',
        title: 'Production Objects',
        subtitle: 'Bàn thao tác và thiết bị sản xuất 2D nhìn từ trên xuống',
        items: OBJECT_CATALOG.filter((o) => o.layer === 'PRODUCTION'),
      },
      {
        layer: 'RUNTIME',
        title: 'Runtime Objects',
        subtitle: 'Lớp thực thi động · độc lập với hình học Physical',
        items: OBJECT_CATALOG.filter((o) => o.layer === 'RUNTIME'),
      },
    ];

    if (activeTab === 'PHYSICAL' || activeTab === 'PRODUCTION' || activeTab === 'RUNTIME') {
      return groups.filter((g) => g.layer === activeTab);
    }
    return groups;
  }, [activeTab]);

  const handleSelectCatalogObject = (item: ObjectCatalogItem) => {
    setSelectedObjectId(item.id);
    setCustomWidth(item.defaultWidth);
    setCustomHeight(item.defaultHeight);
    setInspectorRotation(globalRotation);
    setInspectorScale(1.25);
  };

  const activeWcStatus = MES_PREVIEW_STATUSES[wcStatusIdx] ?? MES_PREVIEW_STATUSES[0];

  const resolveSlotState = (slotId: string, base: ObjectInteractiveState): ObjectInteractiveState => {
    if (selectedSlotId === slotId) return 'selected';
    return base;
  };

  const avatarPhotoA =
    avatarMode === 'PHOTO'
      ? sample.workerPhotoA
      : avatarMode === 'BROKEN_URL'
      ? '/broken-url-fallback.jpg'
      : null;
  const avatarPhotoB =
    avatarMode === 'PHOTO'
      ? sample.workerPhotoB
      : avatarMode === 'BROKEN_URL'
      ? '/broken-url-fallback-b.jpg'
      : null;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 overflow-hidden">
      {/* Top Design Review Header */}
      <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Layout nhà máy</span>
          </button>
          <div className="h-5 w-px bg-slate-200 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-display font-semibold text-slate-900 truncate">
              Factory Map Object Library &amp; Playground
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Minimal 2D Top-down Vector SVG · 25 Reusable Components · Physical / Production / Runtime Layers
            </p>
          </div>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Nhóm Object Library"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200"
        >
          {(
            [
              { id: 'ALL', label: 'Tất cả (25)' },
              { id: 'PHYSICAL', label: 'Physical (9)' },
              { id: 'PRODUCTION', label: 'Production (9)' },
              { id: 'RUNTIME', label: 'Runtime (7)' },
              { id: 'WORKCENTER', label: 'Workcenter Preview' },
            ] as { id: PlaygroundTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Global Interactive Toolbar */}
      <div className="bg-white border-b border-slate-200 px-5 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive State Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500">Trạng thái:</span>
            <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
              {ALL_STATES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setGlobalState(st.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    globalState === st.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scale Presets */}
          <div className="flex items-center gap-1.5">
            <ZoomIn className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-medium text-slate-500">Scale:</span>
            <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
              {SCALE_PRESETS.map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setGlobalScale(sc)}
                  className={`px-2 py-1 text-[11px] font-mono-tabular font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    globalScale === sc
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sc}×
                </button>
              ))}
            </div>
          </div>

          {/* Rotation Presets */}
          <div className="flex items-center gap-1.5">
            <RotateCw className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-medium text-slate-500">Xoay:</span>
            <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
              {ROTATION_PRESETS.map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() => setGlobalRotation(deg)}
                  className={`px-2 py-1 text-[11px] font-mono-tabular font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    globalRotation === deg
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Avatar Fallback Mode & Canvas Grid Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500">Avatar mẫu:</span>
            <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
              {(
                [
                  { id: 'PHOTO', label: 'Ảnh thật' },
                  { id: 'INITIALS', label: 'Initials' },
                  { id: 'BROKEN_URL', label: 'Fallback lỗi ảnh' },
                ] as { id: AvatarDemoMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAvatarMode(m.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    avatarMode === m.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBlueprintGrid((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {showBlueprintGrid ? (
              <>
                <Grid className="w-3.5 h-3.5 text-slate-500" />
                <span>Lưới mặt bằng</span>
              </>
            ) : (
              <>
                <Square className="w-3.5 h-3.5 text-slate-500" />
                <span>Nền trắng</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area: Left Catalog / Workcenter Canvas + Right Object Inspector */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto mes-scroll p-6 space-y-8">
          {/* Combined Workcenter Preview Section (shown on ALL and WORKCENTER tabs) */}
          {(activeTab === 'WORKCENTER' || activeTab === 'ALL') && (
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-display font-semibold text-slate-900">
                    Workcenter Composition Preview
                  </h3>
                  <p className="text-xs text-slate-500">
                    Kết hợp 3 lớp Physical · Production · Runtime thành một Workcenter hoàn chỉnh (click từng Seat trên sơ đồ để kiểm tra trạng thái)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Workcenter Preset Switcher */}
                  <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
                    {(
                      [
                        { id: 'LASER_PUK', label: 'Laser & PUK' },
                        { id: 'SETTING_BENCH', label: 'Setting & Filling' },
                        { id: 'POLISH_CAST', label: 'Polish & Casting' },
                      ] as { id: WorkcenterPreset; label: string }[]
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setWcPreset(p.id)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                          wcPreset === p.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {/* Runtime state selector */}
                  <select
                    aria-label="Trạng thái Runtime Workcenter"
                    value={wcStatusIdx}
                    onChange={(e) => {
                      setWcStatusIdx(Number(e.target.value));
                      setWcRuntimeState('active');
                    }}
                    className="h-7 px-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700"
                  >
                    {MES_PREVIEW_STATUSES.map((st, idx) => (
                      <option key={st.code} value={idx}>
                        {st.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Chế độ lớp Runtime"
                    value={wcRuntimeState}
                    onChange={(e) => setWcRuntimeState(e.target.value as ObjectInteractiveState)}
                    className="h-7 px-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700"
                  >
                    {ALL_STATES.map((st) => (
                      <option key={st.id} value={st.id}>
                        State: {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Layer Toggles & Zoom */}
              <div className="px-5 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    Hiển thị lớp:
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPhysicalLayer}
                      onChange={(e) => setShowPhysicalLayer(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Physical Layer (Nền)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showProductionLayer}
                      onChange={(e) => setShowProductionLayer(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Production Layer (Thiết bị/Bàn)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showRuntimeLayer}
                      onChange={(e) => setShowRuntimeLayer(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Runtime Layer (Nhân sự/Bag/Trạng thái)</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Zoom Canvas:</span>
                  <input
                    type="range"
                    min={0.75}
                    max={1.75}
                    step={0.05}
                    value={wcZoom}
                    onChange={(e) => setWcZoom(Number(e.target.value))}
                    className="w-24 accent-slate-800"
                  />
                  <span className="font-mono-tabular text-slate-700 w-10 text-right">
                    {Math.round(wcZoom * 100)}%
                  </span>
                </div>
              </div>

              {/* Unified Crisp SVG Workcenter Canvas */}
              <div
                className={`p-6 overflow-auto flex items-center justify-center min-h-[420px] ${
                  showBlueprintGrid ? 'factory-blueprint-bg' : 'bg-white'
                }`}
              >
                <svg
                  width={Math.round(760 * wcZoom)}
                  height={Math.round(370 * wcZoom)}
                  viewBox="0 0 760 370"
                  fill="none"
                  shapeRendering="geometricPrecision"
                  className="bg-white border border-slate-200 rounded-md shrink-0"
                >
                  {/* LAYER 1: PHYSICAL OBJECTS */}
                  {showPhysicalLayer && (
                    <g>
                      <ZoneObject
                        asGroup
                        x={20}
                        y={20}
                        width={720}
                        height={330}
                        zoneLabel={
                          wcPreset === 'LASER_PUK'
                            ? 'Zone WC-LSR-01 · Khu Hàn Laser & PUK'
                            : wcPreset === 'SETTING_BENCH'
                            ? 'Zone WC-SET-02 · Khu Setting & Nguội'
                            : 'Zone WC-POL-03 · Khu Đánh bóng & Đúc'
                        }
                      />
                      <WallObject asGroup x={20} y={16} width={720} height={10} variant="EXTERIOR" />
                      <WallObject asGroup x={20} y={344} width={300} height={10} variant="EXTERIOR" />
                      <WallObject asGroup x={388} y={344} width={352} height={10} variant="EXTERIOR" />
                      <DoorObject asGroup x={324} y={294} width={56} height={56} />
                      <ColumnObject asGroup x={26} y={28} width={24} height={24} />
                      <ColumnObject asGroup x={710} y={28} width={24} height={24} />
                      <WalkwayObject asGroup x={190} y={284} width={380} height={36} direction="RIGHT" />
                      <WashBasinObject asGroup x={596} y={38} width={110} height={42} basinCount={2} />
                      <CabinetObject asGroup x={596} y={92} width={110} height={34} compartments={3} />
                    </g>
                  )}

                  {/* LAYER 2: PRODUCTION OBJECTS */}
                  {showProductionLayer && wcPreset === 'LASER_PUK' && (
                    <g>
                      <LaserMachineObject
                        asGroup
                        x={110}
                        y={72}
                        width={64}
                        height={64}
                        machineCode="LSR-01"
                        state={wcRuntimeState === 'active' ? 'active' : 'default'}
                      />
                      <LaserMachineObject
                        asGroup
                        x={198}
                        y={72}
                        width={64}
                        height={64}
                        machineCode="LSR-02"
                        state={wcRuntimeState === 'active' ? 'active' : 'default'}
                      />
                      <PUKMachineObject
                        asGroup
                        x={292}
                        y={76}
                        width={58}
                        height={58}
                        machineCode="PUK-01"
                      />
                      <PUKMachineObject
                        asGroup
                        x={374}
                        y={76}
                        width={58}
                        height={58}
                        machineCode="PUK-02"
                        state="empty"
                      />
                      <SupervisorDeskObject asGroup x={596} y={148} width={110} height={60} label="Tổ trưởng" />
                      <BagStorageRackObject asGroup x={596} y={224} width={110} height={38} slots={6} occupiedSlots={4} />
                    </g>
                  )}

                  {showProductionLayer && wcPreset === 'SETTING_BENCH' && (
                    <g>
                      <DoubleWorkbenchObject
                        asGroup
                        x={110}
                        y={88}
                        width={168}
                        height={94}
                        slotCount={3}
                        label="SET-A"
                      />
                      <DoubleWorkbenchObject
                        asGroup
                        x={320}
                        y={88}
                        width={168}
                        height={94}
                        slotCount={3}
                        label="SET-B"
                      />
                      <AssemblyBenchObject
                        asGroup
                        x={110}
                        y={202}
                        width={168}
                        height={62}
                        bays={3}
                        label="Bàn trung chuyển"
                      />
                      <SupervisorDeskObject asGroup x={596} y={148} width={110} height={60} label="Tổ trưởng" />
                      <BagStorageRackObject asGroup x={596} y={224} width={110} height={38} slots={6} occupiedSlots={5} />
                    </g>
                  )}

                  {showProductionLayer && wcPreset === 'POLISH_CAST' && (
                    <g>
                      <PolishingMachineObject
                        asGroup
                        x={108}
                        y={76}
                        width={82}
                        height={54}
                        machineCode="POL-01"
                        state={wcRuntimeState === 'active' ? 'active' : 'default'}
                      />
                      <PolishingMachineObject
                        asGroup
                        x={214}
                        y={76}
                        width={82}
                        height={54}
                        machineCode="POL-02"
                      />
                      <CastingMachineObject
                        asGroup
                        x={334}
                        y={70}
                        width={70}
                        height={70}
                        machineCode="CST-01"
                        state={wcRuntimeState === 'active' ? 'active' : 'default'}
                      />
                      <SingleWorkbenchObject asGroup x={108} y={196} width={188} height={50} slotCount={3} label="QC-FIN" />
                      <SupervisorDeskObject asGroup x={596} y={148} width={110} height={60} label="Tổ trưởng" />
                      <BagStorageRackObject asGroup x={596} y={224} width={110} height={38} slots={6} occupiedSlots={3} />
                    </g>
                  )}

                  {/* LAYER 3: RUNTIME OBJECTS */}
                  {showRuntimeLayer && wcPreset === 'LASER_PUK' && (
                    <g>
                      <WorkerRuntimeOverlayObject
                        asGroup
                        x={142}
                        y={104}
                        width={56}
                        height={56}
                        avatarUrl={avatarPhotoB}
                        fullName={sample.sampleOverlayWorkerName}
                        workerCode={sample.sampleOverlayWorkerCode}
                        statusColor={activeWcStatus.color}
                        state={resolveSlotState('slot-1', wcRuntimeState)}
                        onClick={() => setSelectedSlotId('slot-1')}
                      />
                      <StatusMarkerObject
                        asGroup
                        x={108}
                        y={42}
                        width={68}
                        height={24}
                        statusCode={activeWcStatus.code}
                        statusColor={activeWcStatus.color}
                        state={wcRuntimeState}
                      />
                      <BagCounterObject
                        asGroup
                        x={144}
                        y={170}
                        width={46}
                        height={22}
                        count={sample.sampleBagQty}
                        accentColor={activeWcStatus.color}
                        state={wcRuntimeState}
                      />

                      <MachineMarkerObject
                        asGroup
                        x={204}
                        y={144}
                        width={52}
                        height={48}
                        machineCode="LSR-02"
                        statusColor="#2563EB"
                        state={resolveSlotState('slot-2', 'active')}
                        onClick={() => setSelectedSlotId('slot-2')}
                      />

                      <WorkerAvatarObject
                        asGroup
                        x={298}
                        y={144}
                        width={46}
                        height={56}
                        avatarUrl={avatarPhotoA}
                        fullName={sample.sampleWorkerName}
                        workerCode={sample.sampleWorkerCode}
                        accentColor={activeWcStatus.color}
                        state={resolveSlotState('slot-3', wcRuntimeState)}
                        onClick={() => setSelectedSlotId('slot-3')}
                      />

                      <EmptySeatObject
                        asGroup
                        x={381}
                        y={146}
                        width={44}
                        height={44}
                        slotLabel="TRỐNG"
                        state={resolveSlotState('slot-4', 'empty')}
                        onClick={() => setSelectedSlotId('slot-4')}
                      />

                      <TransferBagObject
                        asGroup
                        x={452}
                        y={114}
                        width={126}
                        height={44}
                        bagCode={sample.sampleBagCode}
                        quantity={sample.sampleBagQty}
                        accentColor="#EAB308"
                      />
                    </g>
                  )}

                  {showRuntimeLayer && wcPreset === 'SETTING_BENCH' && (
                    <g>
                      {[0, 1, 2].map((idx) => (
                        <React.Fragment key={`top-${idx}`}>
                          <WorkerAvatarObject
                            asGroup
                            x={116 + idx * 54}
                            y={30}
                            width={44}
                            height={54}
                            avatarUrl={idx === 0 ? avatarPhotoA : idx === 1 ? avatarPhotoB : null}
                            fullName={
                              idx === 0
                                ? sample.sampleWorkerName
                                : idx === 1
                                ? sample.sampleOverlayWorkerName
                                : 'Phạm Quốc Bảo'
                            }
                            workerCode={`NV-10${idx + 1}`}
                            accentColor={activeWcStatus.color}
                            state={resolveSlotState(`slot-${idx + 1}`, wcRuntimeState)}
                            onClick={() => setSelectedSlotId(`slot-${idx + 1}`)}
                          />
                          <BagCounterObject
                            asGroup
                            x={116 + idx * 54}
                            y={186}
                            width={44}
                            height={22}
                            count={4 + idx * 2}
                            accentColor={activeWcStatus.color}
                            state={wcRuntimeState}
                          />
                        </React.Fragment>
                      ))}
                      <WorkerAvatarObject
                        asGroup
                        x={328}
                        y={30}
                        width={44}
                        height={54}
                        avatarUrl={avatarPhotoB}
                        fullName={sample.sampleOverlayWorkerName}
                        workerCode={sample.sampleOverlayWorkerCode}
                        accentColor="#2563EB"
                        state={resolveSlotState('slot-4', 'active')}
                        onClick={() => setSelectedSlotId('slot-4')}
                      />
                      <EmptySeatObject
                        asGroup
                        x={386}
                        y={34}
                        width={44}
                        height={44}
                        slotLabel="TRỐNG"
                        state={resolveSlotState('slot-5', 'empty')}
                        onClick={() => setSelectedSlotId('slot-5')}
                      />
                      <StatusMarkerObject
                        asGroup
                        x={328}
                        y={188}
                        width={68}
                        height={24}
                        statusCode={activeWcStatus.code}
                        statusColor={activeWcStatus.color}
                      />
                      <TransferBagObject
                        asGroup
                        x={292}
                        y={214}
                        width={136}
                        height={42}
                        bagCode={sample.sampleBagCode}
                        quantity={sample.sampleBagQty}
                      />
                    </g>
                  )}

                  {showRuntimeLayer && wcPreset === 'POLISH_CAST' && (
                    <g>
                      <WorkerRuntimeOverlayObject
                        asGroup
                        x={148}
                        y={114}
                        width={54}
                        height={54}
                        avatarUrl={avatarPhotoA}
                        fullName={sample.sampleWorkerName}
                        workerCode={sample.sampleWorkerCode}
                        statusColor={activeWcStatus.color}
                        state={resolveSlotState('slot-1', wcRuntimeState)}
                        onClick={() => setSelectedSlotId('slot-1')}
                      />
                      <EmptySeatObject
                        asGroup
                        x={233}
                        y={140}
                        width={44}
                        height={44}
                        slotLabel="TRỐNG"
                        state={resolveSlotState('slot-2', 'empty')}
                        onClick={() => setSelectedSlotId('slot-2')}
                      />
                      <MachineMarkerObject
                        asGroup
                        x={343}
                        y={146}
                        width={52}
                        height={48}
                        machineCode="CST-01"
                        statusColor="#D97706"
                        state={resolveSlotState('slot-3', 'active')}
                        onClick={() => setSelectedSlotId('slot-3')}
                      />
                      <StatusMarkerObject
                        asGroup
                        x={110}
                        y={42}
                        width={68}
                        height={24}
                        statusCode={activeWcStatus.code}
                        statusColor={activeWcStatus.color}
                      />
                      <BagCounterObject
                        asGroup
                        x={186}
                        y={42}
                        width={46}
                        height={24}
                        count={sample.sampleBagQty}
                        accentColor={activeWcStatus.color}
                      />
                      <TransferBagObject
                        asGroup
                        x={430}
                        y={92}
                        width={130}
                        height={42}
                        bagCode={sample.sampleBagCode}
                        quantity={sample.sampleBagQty}
                      />
                    </g>
                  )}
                </svg>
              </div>
            </section>
          )}

          {/* Object Catalog Sections by Group */}
          {activeTab !== 'WORKCENTER' &&
            groupedCatalog.map((group) => (
              <section key={group.layer} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="text-sm font-display font-semibold text-slate-900">
                      {group.title}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {group.items.length} objects · {group.subtitle}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {group.items.map((item) => {
                    const isSelected = selectedObjectId === item.id;
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectCatalogObject(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectCatalogObject(item);
                          }
                        }}
                        className={`text-left bg-white rounded-lg border transition-colors cursor-pointer flex flex-col overflow-hidden ${
                          isSelected
                            ? 'border-blue-600 ring-1 ring-blue-600/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {/* Preview Stage */}
                        <div
                          className={`h-40 flex items-center justify-center p-4 overflow-hidden border-b border-slate-100 ${
                            showBlueprintGrid ? 'factory-grid-bg' : 'bg-slate-50/40'
                          }`}
                        >
                          {renderCatalogObject({
                            id: item.id,
                            state: globalState,
                            scale: globalScale,
                            rotation: globalRotation,
                            sample,
                            avatarMode,
                          })}
                        </div>

                        {/* Unboxed Metadata Footer */}
                        <div className="p-3.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {item.name}
                            </span>
                            <span className="text-[11px] font-mono-tabular text-slate-500 shrink-0">
                              {item.defaultWidth} × {item.defaultHeight} px
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            <span>{item.layer}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.summary}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
        </div>

        {/* Right Side: Interactive Object Inspector & 6-State Matrix */}
        <aside className="w-[340px] shrink-0 bg-white border-l border-slate-200 flex flex-col min-h-0 overflow-y-auto mes-scroll">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-display font-semibold text-slate-900">
                {selectedCatalogItem.name}
              </h3>
              <span className="text-[11px] font-mono-tabular text-slate-500">
                {selectedCatalogItem.layer}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {selectedCatalogItem.summary}
            </p>
          </div>

          {/* Live Zoom / Size / Rotation Sandbox */}
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">Live Transform Test</span>
              <button
                type="button"
                onClick={() => {
                  setCustomWidth(selectedCatalogItem.defaultWidth);
                  setCustomHeight(selectedCatalogItem.defaultHeight);
                  setInspectorScale(1.25);
                  setInspectorRotation(0);
                }}
                className="text-[11px] text-blue-600 hover:text-blue-700 font-medium"
              >
                Đặt lại mặc định
              </button>
            </div>

            <div
              className={`h-36 rounded-md border border-slate-200 flex items-center justify-center overflow-hidden ${
                showBlueprintGrid ? 'factory-blueprint-bg' : 'bg-white'
              }`}
            >
              {renderCatalogObject({
                id: selectedCatalogItem.id,
                state: globalState,
                scale: inspectorScale,
                rotation: inspectorRotation,
                width: customWidth ?? selectedCatalogItem.defaultWidth,
                height: customHeight ?? selectedCatalogItem.defaultHeight,
                sample,
                avatarMode,
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500 flex justify-between">
                  <span>Width (px)</span>
                  <span className="font-mono-tabular text-slate-700">
                    {customWidth ?? selectedCatalogItem.defaultWidth}
                  </span>
                </span>
                <input
                  type="range"
                  min={20}
                  max={220}
                  value={customWidth ?? selectedCatalogItem.defaultWidth}
                  onChange={(e) => setCustomWidth(Number(e.target.value))}
                  className="w-full accent-slate-800"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-500 flex justify-between">
                  <span>Height (px)</span>
                  <span className="font-mono-tabular text-slate-700">
                    {customHeight ?? selectedCatalogItem.defaultHeight}
                  </span>
                </span>
                <input
                  type="range"
                  min={10}
                  max={140}
                  value={customHeight ?? selectedCatalogItem.defaultHeight}
                  onChange={(e) => setCustomHeight(Number(e.target.value))}
                  className="w-full accent-slate-800"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-500 flex justify-between">
                  <span>Scale</span>
                  <span className="font-mono-tabular text-slate-700">
                    {inspectorScale.toFixed(2)}×
                  </span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2.25}
                  step={0.05}
                  value={inspectorScale}
                  onChange={(e) => setInspectorScale(Number(e.target.value))}
                  className="w-full accent-slate-800"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-500 flex justify-between">
                  <span>Rotation</span>
                  <span className="font-mono-tabular text-slate-700">
                    {inspectorRotation}°
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={inspectorRotation}
                  onChange={(e) => setInspectorRotation(Number(e.target.value))}
                  className="w-full accent-slate-800"
                />
              </label>
            </div>
          </div>

          {/* All 6 States Matrix */}
          <div className="p-4 border-b border-slate-200 space-y-2.5">
            <div className="text-xs font-medium text-slate-700">
              Ma trận 6 trạng thái ({selectedCatalogItem.name})
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ALL_STATES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setGlobalState(st.id)}
                  className={`p-2 rounded-md border text-left transition-colors ${
                    globalState === st.id
                      ? 'border-blue-600 bg-blue-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="h-16 flex items-center justify-center overflow-hidden">
                    {renderCatalogObject({
                      id: selectedCatalogItem.id,
                      state: st.id,
                      scale:
                        selectedCatalogItem.defaultWidth > 110
                          ? 0.68
                          : selectedCatalogItem.defaultHeight > 70
                          ? 0.72
                          : 0.9,
                      rotation: 0,
                      sample,
                      avatarMode,
                    })}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-slate-600 text-center">
                    {st.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Prop Fixture Editor (proves zero hardcoded domain data inside objects) */}
          <div className="p-4 space-y-2.5 text-xs">
            <div className="font-medium text-slate-700">
              Dữ liệu truyền qua Props (Preview Only)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 col-span-2">
                <span className="text-[11px] text-slate-500">Tên nhân sự (tính initials)</span>
                <input
                  type="text"
                  value={sample.sampleWorkerName}
                  onChange={(e) =>
                    setSample((prev) => ({ ...prev, sampleWorkerName: e.target.value }))
                  }
                  className="w-full h-7 px-2 border border-slate-200 rounded text-xs text-slate-800"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Mã NV</span>
                <input
                  type="text"
                  value={sample.sampleWorkerCode}
                  onChange={(e) =>
                    setSample((prev) => ({ ...prev, sampleWorkerCode: e.target.value }))
                  }
                  className="w-full h-7 px-2 border border-slate-200 rounded text-xs font-mono-tabular text-slate-800"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Mã Máy</span>
                <input
                  type="text"
                  value={sample.sampleMachineCode}
                  onChange={(e) =>
                    setSample((prev) => ({ ...prev, sampleMachineCode: e.target.value }))
                  }
                  className="w-full h-7 px-2 border border-slate-200 rounded text-xs font-mono-tabular text-slate-800"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Số lượng Bag</span>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={sample.sampleBagQty}
                  onChange={(e) =>
                    setSample((prev) => ({
                      ...prev,
                      sampleBagQty: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full h-7 px-2 border border-slate-200 rounded text-xs font-mono-tabular text-slate-800"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Mã Bag</span>
                <input
                  type="text"
                  value={sample.sampleBagCode}
                  onChange={(e) =>
                    setSample((prev) => ({ ...prev, sampleBagCode: e.target.value }))
                  }
                  className="w-full h-7 px-2 border border-slate-200 rounded text-xs font-mono-tabular text-slate-800"
                />
              </label>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
