import React, { useState } from 'react';
import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Factory,
  Gauge,
  LayoutGrid,
  Layers,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface MasterLayoutProps {
  children: React.ReactNode;
  siteName: string;
  unitName: string;
  isFullscreen: boolean;
  activeNavId?: string;
  onSelectNavId?: (id: string) => void;
}

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active?: boolean;
}

interface SidebarModule {
  group: string;
  activeGroup?: boolean;
  items: SidebarItem[];
}

const SIDEBAR_MODULES: SidebarModule[] = [
  {
    group: 'Dữ liệu nền',
    items: [
      { id: 'master-site', label: 'Nhà máy & Phân xưởng', icon: Factory },
      { id: 'master-wc', label: 'Workcenter & Máy', icon: Layers },
      { id: 'master-hr', label: 'Nhân sự & Bậc nghề', icon: Users },
    ],
  },
  {
    group: 'Thực thi sản xuất',
    activeGroup: true,
    items: [
      { id: 'mes-orders', label: 'Lệnh sản xuất (MO)', icon: ClipboardList },
      { id: 'mes-layout', label: 'Layout nhà máy', icon: LayoutGrid, active: true },
      { id: 'mes-layout-2', label: 'Layout nhà máy 2', icon: LayoutGrid },
      { id: 'mes-bags', label: 'Theo dõi Bag', icon: Boxes },
      { id: 'mes-oee', label: 'Hiệu suất thiết bị', icon: Gauge },
    ],
  },
  {
    group: 'Chất lượng & Hệ thống',
    items: [
      { id: 'qc-aql', label: 'Kiểm định AQL', icon: ShieldCheck },
      { id: 'sys-config', label: 'Cấu hình MES', icon: Settings },
    ],
  },
];

export const MasterLayout: React.FC<MasterLayoutProps> = ({
  children,
  siteName,
  unitName,
  isFullscreen,
  activeNavId = 'mes-layout',
  onSelectNavId,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [scopeNoticeItem, setScopeNoticeItem] = useState<string | null>(null);

  if (isFullscreen) {
    return (
      <div className="h-screen w-screen overflow-hidden bg-slate-50 flex flex-col">
        {children}
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-100 flex text-slate-900">
      {/* Left Master Navigation Sidebar */}
      <aside
        className={`bg-slate-900 text-slate-200 flex flex-col shrink-0 border-r border-slate-800 transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {/* Brand Header */}
        <div className="h-13 px-3.5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center text-white font-display font-bold text-xs shrink-0">
              M
            </div>
            {!sidebarCollapsed && (
              <span className="font-display font-semibold text-sm tracking-tight text-white whitespace-nowrap truncate">
                MES Operations
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={sidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors shrink-0"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-5 mes-scroll" aria-label="MES Sidebar">
          {SIDEBAR_MODULES.map((mod) => (
            <div key={mod.group}>
              {!sidebarCollapsed && (
                <div
                  className={`px-2.5 mb-1.5 text-[11px] font-medium tracking-wide ${
                    mod.activeGroup ? 'text-blue-400' : 'text-slate-500'
                  }`}
                >
                  {mod.group}
                </div>
              )}
              <ul className="space-y-0.5">
                {mod.items.map((item) => {
                  const Icon = item.icon;
                  const isInteractiveLayout =
                    item.id === 'mes-layout' || item.id === 'mes-layout-2';
                  const isActive = isInteractiveLayout
                    ? activeNavId === item.id
                    : Boolean(item.active) && !activeNavId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (isInteractiveLayout) {
                            setScopeNoticeItem(null);
                            onSelectNavId?.(item.id);
                          } else {
                            setScopeNoticeItem(item.label);
                          }
                        }}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-blue-600/20 text-white font-medium border border-blue-500/30'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-blue-400' : 'text-slate-400'
                          }`}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Scope Notice Toast inside Sidebar if user clicks another page */}
        {scopeNoticeItem && !sidebarCollapsed && (
          <div className="mx-2.5 mb-2.5 p-2.5 rounded-md bg-slate-800 border border-slate-700 text-xs text-slate-300">
            <div className="font-medium text-white mb-0.5">Phạm vi Phase 1</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Trang <span className="text-slate-200">{scopeNoticeItem}</span> nằm ngoài phạm vi Page Redesign hiện tại.
            </p>
            <button
              type="button"
              onClick={() => setScopeNoticeItem(null)}
              className="mt-1.5 text-[11px] text-blue-400 hover:text-blue-300 font-medium"
            >
              Đóng thông báo
            </button>
          </div>
        )}

        {/* User Footer */}
        <div className="p-3 border-t border-slate-800 flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center text-xs font-semibold shrink-0">
            FM
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-100 truncate">Trần Minh Khôi</div>
              <div className="text-[11px] text-slate-400 truncate">Factory Manager</div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Inherited Master Top Breadcrumb Bar */}
        <header className="h-11 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="whitespace-nowrap shrink-0">Thực thi sản xuất</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-900 whitespace-nowrap shrink-0">
              {activeNavId === 'mes-layout-2' ? 'Layout nhà máy 2' : 'Layout nhà máy'}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline truncate text-slate-500">
              {siteName} · {unitName}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
            <span className="hidden md:inline whitespace-nowrap">Ca sáng · 06:00 – 14:00</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="font-mono-tabular text-slate-700 whitespace-nowrap">Phase 1 · Monitor UI</span>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50">
          {children}
        </main>
      </div>
    </div>
  );
};
