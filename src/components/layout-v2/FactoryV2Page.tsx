import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BagTransferEvent,
  Building,
  DemoScenario,
  DispatchPendingBag,
  DisplayMode,
  Floor,
  FloorLayout,
  Machine,
  PageMode,
  PhysicalViewMode,
  ProductionLine,
  ProductionUnit,
  RuntimeActivityEvent,
  SearchResultItem,
  Seat,
  Site,
  Workcenter,
  Worker,
} from '../../types/mes';
import { ModeFilterValue, StatusFilterValue } from '../SearchToolbar';
import { LayoutExplorer } from '../LayoutExplorer';
import { CanvasFocusRequest, FactoryCanvas2D } from '../FactoryCanvas2D';
import { ResourcePanel } from '../ResourcePanel';
import { BuilderPreviewMode } from '../BuilderPreviewMode';
import { DispatchBagQueuePanel } from '../DispatchBagQueuePanel';
import { DispatchTargetPanel } from '../DispatchTargetPanel';
import { ObjectLibraryPlayground } from '../object-library/ObjectLibraryPlayground';
import { FactoryV2Header } from './FactoryV2Header';
import { FactoryV2Toolbar } from './FactoryV2Toolbar';
import { FactoryV2DetailPanel } from './FactoryV2DetailPanel';

export interface FactoryV2PageProps {
  sites: Site[];
  buildingsInSite: Building[];
  buildingFloors: Floor[];
  allFloorsInScope: Floor[];
  floorLayouts: Record<string, FloorLayout>;
  activeBuilding: Building | undefined;
  activeFloor: Floor | undefined;
  activeFloorLayout: FloorLayout | undefined;
  headerUnits: ProductionUnit[];
  siteUnits: ProductionUnit[];
  activeUnits: ProductionUnit[];
  allScopeLines: ProductionLine[];
  siteLines: ProductionLine[];
  scopedLines: ProductionLine[];
  siteWcs: Workcenter[];
  allScopeWcs: Workcenter[];
  scopedWcs: Workcenter[];
  liveSeats: Seat[];
  allScopeSeats: Seat[];
  siteSeats: Seat[];
  scopedSeats: Seat[];
  siteWorkers: Worker[];
  scopeWorkers: Worker[];
  siteMachines: Machine[];
  scopeMachines: Machine[];
  bagCountByFloor: Record<string, number>;
  seatCountByFloor: Record<string, number>;
  canvasWidth: number;
  canvasHeight: number;
  selectedSiteId: string;
  selectedUnitId: string;
  selectedLineFilter: string;
  physicalViewMode: PhysicalViewMode;
  pageMode: PageMode;
  displayMode: DisplayMode;
  demoScenario: DemoScenario;
  isFullscreen: boolean;
  explorerOpen: boolean;
  resourcePanelOpen: boolean;
  isObjectLibraryOpen: boolean;
  isSimulationPlaying: boolean;
  animationsPaused: boolean;
  prefersReducedMotion: boolean;
  motionEnabled: boolean;
  isEmptyScenario: boolean;
  siteDisplayName: string;
  physicalScopeLabel: string | undefined;
  // Selection
  selectedSeatId: string | null;
  selectedWcId: string | null;
  selectedLineId: string | null;
  selectedSeat: Seat | null;
  detailSite: Site | undefined;
  detailBuilding: Building | undefined;
  detailFloor: Floor | undefined;
  detailUnit: ProductionUnit | undefined;
  detailLine: ProductionLine | undefined;
  detailWc: Workcenter | undefined;
  detailWorker: Worker | undefined;
  detailMachine: Machine | undefined;
  // Search & Filter
  rawSearchQuery: string;
  searchResults: SearchResultItem[];
  activeResultIndex: number;
  hasActiveSearchHighlight: boolean;
  statusFilter: StatusFilterValue;
  modeFilter: ModeFilterValue;
  matchedSeatIds: Set<string>;
  matchedWcIds: Set<string>;
  matchedLineIds: Set<string>;
  pulsingTargetId: string | null;
  hasActiveHighlightOrFilter: boolean;
  focusRequest: CanvasFocusRequest | null;
  // Motion / Live overlays
  activeTransfer: BagTransferEvent | null;
  arrivalPulseMap: Record<string, number>;
  updatePulseMap: Record<string, number>;
  badgePulseMap: Record<string, number>;
  resourcePulseMap: Record<string, number>;
  activityEvents: RuntimeActivityEvent[];
  // Dispatch
  pendingDispatchBags: DispatchPendingBag[];
  selectedDispatchBagIds: string[];
  selectedDispatchBags: DispatchPendingBag[];
  selectedDispatchResource: { kind: 'WORKER' | 'MACHINE'; id: string } | null;
  dispatchNotice: { kind: 'success' | 'error'; text: string } | null;
  dispatchHasActiveSelection: boolean;
  dispatchMatchedSeatIds: Set<string>;
  dispatchHintMap: Record<string, string>;
  // Handlers
  onChangeSite: (siteId: string) => void;
  onChangeBuilding: (buildingId: string) => void;
  onSelectFloor: (floorId: string, buildingId?: string) => void;
  onChangePhysicalViewMode: (mode: PhysicalViewMode) => void;
  onChangeUnit: (unitId: string) => void;
  onChangeLineFilter: (val: string) => void;
  onChangePageMode: (mode: PageMode) => void;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onChangeDemoScenario: (scenario: DemoScenario) => void;
  onToggleFullscreen: () => void;
  onToggleExplorer: () => void;
  onToggleResourcePanel: () => void;
  onToggleObjectLibrary: () => void;
  onCloseObjectLibrary: () => void;
  onToggleSimulation: () => void;
  onToggleAnimationsPaused: () => void;
  onQueryChange: (val: string) => void;
  onSelectSearchResult: (result: SearchResultItem, index: number) => void;
  onStepSearchResult: (dir: -1 | 1) => void;
  onClearSearch: () => void;
  onChangeStatusFilter: (val: StatusFilterValue) => void;
  onChangeModeFilter: (val: ModeFilterValue) => void;
  onResetAllFilters: () => void;
  onFocusLine: (line: ProductionLine) => void;
  onFocusWorkcenter: (wc: Workcenter) => void;
  onFocusSeat: (seat: Seat) => void;
  onLocateSeatById: (seatId: string) => void;
  onSelectSeat: (seat: Seat) => void;
  onSelectWc: (wc: Workcenter) => void;
  onSelectLine: (line: ProductionLine) => void;
  onClearSelection: () => void;
  onSelectTargetSeatDispatch: (seat: Seat) => void;
  onFocusActivityEvent: (event: RuntimeActivityEvent) => void;
  onJumpToTransferDest: (transfer: BagTransferEvent) => void;
  onResetEmptyFilter: () => void;
  onToggleDispatchBag: (bagId: string) => void;
  onSetSelectedDispatchBagIds: (ids: string[]) => void;
  onSelectResourceForAssign: (res: { kind: 'WORKER' | 'MACHINE'; id: string } | null) => void;
  onClearDispatchSelection: () => void;
  onDropOnSeat: (seat: Seat, e: React.DragEvent<HTMLDivElement>) => void;
  onConfirmBagDispatch: (seatId: string, bagIds: string[]) => void;
  onConfirmAssignWorker: (seatId: string, workerId: string) => void;
  onConfirmAssignMachine: (seatId: string, machineId: string) => void;
}

/**
 * Layout nhà máy 2 — Minimal Control Center, Progressive Disclosure & Maximum Canvas.
 * Reuses all shared MES Canvas, Dispatch, Builder, Object Library, and Data layers untouched.
 */
export const FactoryV2Page: React.FC<FactoryV2PageProps> = (props) => {
  const {
    sites,
    buildingsInSite,
    buildingFloors,
    allFloorsInScope,
    floorLayouts,
    activeBuilding,
    activeFloor,
    activeFloorLayout,
    headerUnits,
    siteUnits,
    activeUnits,
    allScopeLines,
    siteLines,
    scopedLines,
    siteWcs,
    allScopeWcs,
    scopedWcs,
    liveSeats,
    allScopeSeats,
    siteSeats,
    scopedSeats,
    siteWorkers,
    scopeWorkers,
    siteMachines,
    scopeMachines,
    bagCountByFloor,
    seatCountByFloor,
    canvasWidth,
    canvasHeight,
    selectedSiteId,
    selectedUnitId,
    selectedLineFilter,
    physicalViewMode,
    pageMode,
    displayMode,
    demoScenario,
    isFullscreen,
    explorerOpen,
    resourcePanelOpen,
    isObjectLibraryOpen,
    isSimulationPlaying,
    animationsPaused,
    prefersReducedMotion,
    motionEnabled,
    isEmptyScenario,
    siteDisplayName,
    physicalScopeLabel,
    selectedSeatId,
    selectedWcId,
    selectedLineId,
    selectedSeat,
    detailSite,
    detailBuilding,
    detailFloor,
    detailUnit,
    detailLine,
    detailWc,
    detailWorker,
    detailMachine,
    rawSearchQuery,
    searchResults,
    activeResultIndex,
    hasActiveSearchHighlight,
    statusFilter,
    modeFilter,
    matchedSeatIds,
    matchedWcIds,
    matchedLineIds,
    pulsingTargetId,
    hasActiveHighlightOrFilter,
    focusRequest,
    activeTransfer,
    arrivalPulseMap,
    updatePulseMap,
    badgePulseMap,
    resourcePulseMap,
    activityEvents,
    pendingDispatchBags,
    selectedDispatchBagIds,
    selectedDispatchBags,
    selectedDispatchResource,
    dispatchNotice,
    dispatchHasActiveSelection,
    dispatchMatchedSeatIds,
    dispatchHintMap,
  } = props;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <FactoryV2Header
        sites={sites}
        buildings={buildingsInSite}
        buildingFloors={buildingFloors}
        selectedSiteId={selectedSiteId}
        selectedBuildingId={activeBuilding?.id ?? ''}
        selectedFloorId={activeFloor?.id ?? ''}
        physicalViewMode={physicalViewMode}
        pageMode={pageMode}
        demoScenario={demoScenario}
        isFullscreen={isFullscreen}
        explorerOpen={explorerOpen}
        resourcePanelOpen={resourcePanelOpen}
        isSimulationPlaying={isSimulationPlaying}
        animationsPaused={animationsPaused}
        prefersReducedMotion={prefersReducedMotion}
        isObjectLibraryOpen={isObjectLibraryOpen}
        onChangeSite={props.onChangeSite}
        onChangeBuilding={props.onChangeBuilding}
        onSelectFloor={(fId) => props.onSelectFloor(fId, activeBuilding?.id)}
        onChangePhysicalViewMode={props.onChangePhysicalViewMode}
        onChangePageMode={props.onChangePageMode}
        onChangeDemoScenario={props.onChangeDemoScenario}
        onToggleFullscreen={props.onToggleFullscreen}
        onToggleExplorer={props.onToggleExplorer}
        onToggleResourcePanel={props.onToggleResourcePanel}
        onToggleSimulation={props.onToggleSimulation}
        onToggleAnimationsPaused={props.onToggleAnimationsPaused}
        onToggleObjectLibrary={props.onToggleObjectLibrary}
      />

      {isObjectLibraryOpen ? (
        <ObjectLibraryPlayground onExit={props.onCloseObjectLibrary} />
      ) : pageMode === 'BUILDER' ? (
        <BuilderPreviewMode
          buildings={buildingsInSite}
          floors={allFloorsInScope}
          floorLayouts={floorLayouts}
          units={siteUnits}
          lines={siteLines}
          workcenters={siteWcs}
          seats={siteSeats}
          selectedBuildingId={activeBuilding?.id ?? buildingsInSite[0]?.id ?? ''}
          selectedFloorId={activeFloor?.id ?? allFloorsInScope[0]?.id ?? ''}
          onSwitchToMonitor={() => props.onChangePageMode('MONITOR')}
        />
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <FactoryV2Toolbar
            pageMode={pageMode}
            lines={scopedLines}
            workcenters={scopedWcs}
            seats={scopedSeats}
            workers={scopeWorkers}
            machines={scopeMachines}
            isEmptyScenario={isEmptyScenario}
            query={rawSearchQuery}
            onQueryChange={props.onQueryChange}
            results={searchResults}
            activeResultIndex={activeResultIndex}
            hasActiveSearchHighlight={hasActiveSearchHighlight}
            onSelectResult={props.onSelectSearchResult}
            onStepResult={props.onStepSearchResult}
            onClearSearch={props.onClearSearch}
            statusFilter={statusFilter}
            onChangeStatusFilter={props.onChangeStatusFilter}
            modeFilter={modeFilter}
            onChangeModeFilter={props.onChangeModeFilter}
            units={headerUnits}
            allLines={allScopeLines}
            selectedUnitId={selectedUnitId}
            selectedLineFilter={selectedLineFilter}
            onChangeUnit={props.onChangeUnit}
            onChangeLineFilter={props.onChangeLineFilter}
            onResetAllFilters={props.onResetAllFilters}
            dispatchSelectedCount={
              selectedDispatchBagIds.length + (selectedDispatchResource ? 1 : 0)
            }
            onClearDispatchSelection={props.onClearDispatchSelection}
          />

          {/* Main Workspace: Maximum Canvas */}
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
                onToggleBag={props.onToggleDispatchBag}
                onSetSelectedBagIds={props.onSetSelectedDispatchBagIds}
                onSelectResourceForAssign={props.onSelectResourceForAssign}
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
                  onFocusLine={props.onFocusLine}
                  onFocusWorkcenter={props.onFocusWorkcenter}
                  onFocusSeat={props.onFocusSeat}
                />
              )
            )}

            <FactoryCanvas2D
              uiMode="MINIMAL"
              physicalViewMode={physicalViewMode}
              sites={sites}
              buildings={buildingsInSite}
              buildingFloors={buildingFloors}
              allFloorsInScope={allFloorsInScope}
              floorLayouts={floorLayouts}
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
              onChangeDisplayMode={props.onChangeDisplayMode}
              onChangePhysicalViewMode={props.onChangePhysicalViewMode}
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
              onDropOnSeat={props.onDropOnSeat}
              onSelectSeat={props.onSelectSeat}
              onSelectWc={props.onSelectWc}
              onSelectLine={props.onSelectLine}
              onSelectBuildingOverview={() => props.onChangePhysicalViewMode('BUILDING_OVERVIEW')}
              onSelectBuilding={props.onChangeBuilding}
              onSelectFloor={props.onSelectFloor}
              onFocusActivityEvent={props.onFocusActivityEvent}
              onJumpToTransferDest={props.onJumpToTransferDest}
              onReconnectDemo={() => props.onChangeDemoScenario('LIVE')}
              onResetEmptyFilter={props.onResetEmptyFilter}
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
                onSelectTargetSeat={props.onSelectTargetSeatDispatch}
                onConfirmBagDispatch={props.onConfirmBagDispatch}
                onConfirmAssignWorker={props.onConfirmAssignWorker}
                onConfirmAssignMachine={props.onConfirmAssignMachine}
                onClearTarget={props.onClearSelection}
              />
            ) : (
              <AnimatePresence>
                {(selectedSeat || detailWc || detailLine) && !isEmptyScenario && (
                  <motion.div
                    key="v2-detail-panel-slide"
                    initial={motionEnabled ? { x: 24, opacity: 0 } : false}
                    animate={{ x: 0, opacity: 1 }}
                    exit={motionEnabled ? { x: 24, opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: motionEnabled ? 0.18 : 0, ease: [0.16, 1, 0.3, 1] }}
                    className="flex shrink-0 h-full overflow-hidden"
                  >
                    <FactoryV2DetailPanel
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
                              const w = siteWcs.find((wc) => wc.id === s.wcId);
                              return w?.parentType === 'LINE' && w.parentId === detailLine.id;
                            })
                          : scopedSeats
                      }
                      onClose={props.onClearSelection}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>

          {resourcePanelOpen && (
            <ResourcePanel
              lines={allScopeLines}
              workcenters={allScopeWcs}
              seats={allScopeSeats}
              workers={scopeWorkers}
              machines={scopeMachines}
              isEmptyScenario={demoScenario === 'EMPTY_LAYOUT'}
              onLocateSeat={props.onLocateSeatById}
              onClose={props.onToggleResourcePanel}
            />
          )}
        </div>
      )}
    </div>
  );
};
