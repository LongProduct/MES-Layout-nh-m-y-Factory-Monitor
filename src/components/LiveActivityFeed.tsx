import React, { useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Package,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { RuntimeActivityEvent, RuntimeActivityType } from '../types/mes';

interface LiveActivityFeedProps {
  events: RuntimeActivityEvent[];
  motionEnabled: boolean;
  isSimulationPlaying: boolean;
  onFocusEvent: (event: RuntimeActivityEvent) => void;
}

const EVENT_ICON: Record<RuntimeActivityType, React.ComponentType<{ className?: string }>> = {
  BAG_TRANSFER: ArrowRightLeft,
  STATUS_CHANGE: RefreshCw,
  BAG_COUNT: Package,
  RESOURCE_ASSIGN: UserCheck,
};

export const LiveActivityFeed: React.FC<LiveActivityFeedProps> = ({
  events,
  motionEnabled,
  isSimulationPlaying,
  onFocusEvent,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="flex flex-col items-start gap-1.5">
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="activity-feed-drawer"
            initial={motionEnabled ? { opacity: 0, y: 10, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionEnabled ? { opacity: 0, y: 8, scale: 0.98 } : { opacity: 0 }}
            transition={{ duration: motionEnabled ? 0.18 : 0, ease: [0.16, 1, 0.3, 1] }}
            className="w-80 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md shadow-md overflow-hidden"
          >
            <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/90">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Activity className="w-3.5 h-3.5 text-blue-600" />
                <span>Luồng sự kiện trực tiếp</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-500">
                <span>{isSimulationPlaying ? 'Đang chạy' : 'Tạm dừng'}</span>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Thu gọn Live Activity Feed"
                  className="p-0.5 rounded hover:bg-slate-200/70 text-slate-500"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto mes-scroll divide-y divide-slate-100">
              {events.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-slate-500">
                  Chưa ghi nhận sự kiện runtime trong phiên hiện tại.
                </div>
              ) : (
                events.map((ev) => {
                  const Icon = EVENT_ICON[ev.type];
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFocusEvent(ev);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <span
                        className="mt-1 w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: ev.statusColor }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-slate-900 truncate flex items-center gap-1">
                            <Icon className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">{ev.title}</span>
                          </span>
                          <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                            {ev.timestampLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5 font-mono-tabular">
                          {ev.detail}
                        </div>
                        {ev.fromFloorLabel && ev.toFloorLabel && (
                          <div className="text-[10px] font-medium text-amber-700 truncate mt-0.5">
                            {ev.fromFloorLabel} → {ev.toFloorLabel}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Collapsible Trigger */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setExpanded((v) => !v);
        }}
        className="flex items-center gap-2 px-3 py-1.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-md shadow-xs text-xs text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
      >
        <Activity className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span className="font-medium">Hoạt động trực tiếp</span>
        <span className="font-mono-tabular text-[11px] text-slate-500">
          · {events.length}
        </span>
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        )}
      </button>
    </div>
  );
};
