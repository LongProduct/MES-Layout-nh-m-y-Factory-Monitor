import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  Search,
  X,
} from 'lucide-react';
import {
  BagExecutionStatus,
  ExecutionMode,
  SearchResultItem,
} from '../types/mes';

export type StatusFilterValue = 'ALL' | BagExecutionStatus | 'EMPTY' | 'UNVERIFIED';
export type ModeFilterValue = 'ALL' | ExecutionMode;

interface SearchToolbarProps {
  query: string;
  onQueryChange: (val: string) => void;
  results: SearchResultItem[];
  activeResultIndex: number;
  hasActiveSearchHighlight: boolean;
  onSelectResult: (result: SearchResultItem, index: number) => void;
  onStepResult: (dir: -1 | 1) => void;
  onClearSearch: () => void;
  statusFilter: StatusFilterValue;
  onChangeStatusFilter: (val: StatusFilterValue) => void;
  modeFilter: ModeFilterValue;
  onChangeModeFilter: (val: ModeFilterValue) => void;
}

const TYPE_LABEL: Record<SearchResultItem['type'], string> = {
  LINE: 'Line',
  WORKCENTER: 'WC',
  SEAT: 'Seat',
  WORKER: 'Công nhân',
  MACHINE: 'Máy',
  MO: 'Lệnh SX',
  BAG: 'Bag (Demo)',
};

export const SearchToolbar: React.FC<SearchToolbarProps> = ({
  query,
  onQueryChange,
  results,
  activeResultIndex,
  hasActiveSearchHighlight,
  onSelectResult,
  onStepResult,
  onClearSearch,
  statusFilter,
  onChangeStatusFilter,
  modeFilter,
  onChangeModeFilter,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl+F shortcut to focus Layout Search (US-MS-03)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        if (query.trim()) {
          setDropdownOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query]);

  // Click outside closes dropdown, keeping highlight intact (US-MS-03 AC04)
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [results]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setDropdownOpen(false);
      onClearSearch();
      inputRef.current?.blur();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!dropdownOpen && results.length > 0) {
        setDropdownOpen(true);
      } else if (results.length > 0) {
        setHighlightedIdx((prev) => (prev + 1) % results.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setHighlightedIdx((prev) => (prev - 1 + results.length) % results.length);
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (results.length > 0) {
        const target = results[highlightedIdx] ?? results[0];
        const idx = highlightedIdx < results.length ? highlightedIdx : 0;
        onSelectResult(target, idx);
        setDropdownOpen(false);
      }
    }
  };

  return (
    <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
      {/* US-MS-03 Search Box */}
      <div className="flex items-center gap-2 flex-1 min-w-[280px] max-w-xl" ref={containerRef}>
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => {
              if (query.trim()) setDropdownOpen(true);
            }}
            onChange={(e) => {
              const val = e.target.value;
              onQueryChange(val);
              if (val.trim()) {
                setDropdownOpen(true);
              } else {
                setDropdownOpen(false);
                onClearSearch();
              }
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Tìm xuyên tầng: Line, WC, Seat, Công nhân, Máy, MO hoặc Bag (Ctrl+F)..."
            aria-label="Tìm kiếm xuyên tầng trên Layout nhà máy"
            className="w-full h-8 pl-8 pr-8 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                onClearSearch();
                setDropdownOpen(false);
                inputRef.current?.focus();
              }}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Dropdown Suggestions */}
          {dropdownOpen && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-40 max-h-72 overflow-y-auto mes-scroll">
              {results.length === 0 ? (
                <div className="px-3 py-4 text-xs text-slate-500 text-center">
                  Không tìm thấy kết quả phù hợp cho “{query.trim()}”.
                </div>
              ) : (
                <ul role="listbox" aria-label="Gợi ý tìm kiếm Layout">
                  {results.map((item, idx) => {
                    const isActive = idx === highlightedIdx;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          onClick={() => {
                            onSelectResult(item, idx);
                            setDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left flex items-center justify-between gap-3 border-b border-slate-100 last:border-b-0 transition-colors ${
                            isActive ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono-tabular font-semibold text-slate-900">
                                {item.code}
                              </span>
                              <span className="text-slate-400" aria-hidden="true">·</span>
                              <span className="font-medium text-slate-800 truncate">
                                {item.title}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {item.subtitle}
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0">
                            {TYPE_LABEL[item.type]}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Multi-result Previous / Next cycling (US-MS-03) */}
        {hasActiveSearchHighlight && results.length > 0 && (
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-1.5 h-8 shrink-0">
            <span className="text-[11px] font-mono-tabular text-slate-700 px-1.5">
              {activeResultIndex + 1}/{results.length}
            </span>
            <button
              type="button"
              onClick={() => onStepResult(-1)}
              title="Kết quả trước"
              aria-label="Kết quả trước"
              className="p-1 rounded hover:bg-slate-100 text-slate-600"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onStepResult(1)}
              title="Kết quả tiếp theo"
              aria-label="Kết quả tiếp theo"
              className="p-1 rounded hover:bg-slate-100 text-slate-600"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClearSearch}
              title="Bỏ chọn tìm kiếm (Esc)"
              className="text-[11px] text-slate-500 hover:text-slate-900 px-1.5"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Status & Mode Filters */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Filter className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Lọc:</span>
        </div>

        {/* Status Segmented Filter */}
        <div className="flex items-center p-0.5 bg-white border border-slate-200 rounded-md">
          {(
            [
              { value: 'ALL', label: 'Tất cả' },
              { value: 'ON', label: 'ON' },
              { value: 'SETUP', label: 'SETUP' },
              { value: 'IN', label: 'IN' },
              { value: 'OFF', label: 'OFF' },
              { value: 'OUT', label: 'OUT' },
              { value: 'UNVERIFIED', label: 'Chưa X.Minh' },
              { value: 'EMPTY', label: 'Trống' },
            ] as { value: StatusFilterValue; label: string }[]
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChangeStatusFilter(opt.value)}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === opt.value
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Execution Mode Filter */}
        <select
          aria-label="Lọc theo chế độ thực thi"
          value={modeFilter}
          onChange={(e) => onChangeModeFilter(e.target.value as ModeFilterValue)}
          className="h-8 px-2.5 text-[11px] font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="ALL">Chế độ: Tất cả</option>
          <option value="HUMAN_ONLY">HUMAN_ONLY (Thủ công)</option>
          <option value="HUMAN_MACHINE">HUMAN_MACHINE (Máy & Người)</option>
        </select>
      </div>
    </div>
  );
};
