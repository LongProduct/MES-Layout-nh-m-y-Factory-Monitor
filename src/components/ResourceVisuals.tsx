import React from 'react';
import { Machine, Worker } from '../types/mes';

const AVATAR_PALETTES = [
  { bg: '#DBEAFE', text: '#1E40AF', ring: '#93C5FD' },
  { bg: '#DCFCE7', text: '#166534', ring: '#86EFAC' },
  { bg: '#FEF3C7', text: '#92400E', ring: '#FCD34D' },
  { bg: '#E0E7FF', text: '#3730A3', ring: '#A5B4FC' },
  { bg: '#CCFBF1', text: '#115E59', ring: '#5EEAD4' },
  { bg: '#FCE7F3', text: '#9D174D', ring: '#F9A8D4' },
];

export function getWorkerInitials(fullName: string): string {
  const clean = fullName.replace(/\([^)]*\)/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hashId(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export const WorkerAvatar: React.FC<{
  worker: Worker;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}> = React.memo(({ worker, size = 'sm', className = '' }) => {
  const palette = AVATAR_PALETTES[hashId(worker.id) % AVATAR_PALETTES.length];
  const initials = getWorkerInitials(worker.fullName);

  const dims =
    size === 'xs'
      ? 'w-4 h-4 text-[7px]'
      : size === 'sm'
      ? 'w-5 h-5 text-[8px]'
      : size === 'md'
      ? 'w-6 h-6 text-[9px]'
      : 'w-8 h-8 text-[11px]';

  return (
    <span
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        borderColor: palette.ring,
      }}
      className={`inline-flex items-center justify-center rounded-full border font-bold tracking-tight shrink-0 select-none ${dims} ${className}`}
    >
      {initials}
    </span>
  );
});

export type MachineVisualKind =
  | 'LASER'
  | 'PUK'
  | 'POLISH'
  | 'CNC_MM'
  | 'CASTING'
  | 'WAX_3D'
  | 'PLATING'
  | 'GENERIC';

export function resolveMachineVisualKind(
  machine?: Machine,
  hintText?: string
): MachineVisualKind {
  const raw = `${machine?.assetCode ?? ''} ${machine?.machineGroup ?? ''} ${hintText ?? ''}`.toLowerCase();
  if (raw.includes('lsr') || raw.includes('laser')) return 'LASER';
  if (raw.includes('puk')) return 'PUK';
  if (raw.includes('pol') || raw.includes('đánh bóng') || raw.includes('polish')) return 'POLISH';
  if (raw.includes('m-mm') || raw.includes('phay') || raw.includes('cnc')) return 'CNC_MM';
  if (raw.includes('cast') || raw.includes('đúc')) return 'CASTING';
  if (raw.includes('3dw') || raw.includes('sáp') || raw.includes('3d')) return 'WAX_3D';
  if (raw.includes('plat') || raw.includes('xi mạ')) return 'PLATING';
  return 'GENERIC';
}

/**
 * Crisp 2D Machine Illustration SVG customized by Jewelry Manufacturing Machine Type.
 */
export const MachineIllustration2D: React.FC<{
  machine?: Machine;
  hintText?: string;
  isRunning?: boolean;
  isSetup?: boolean;
  className?: string;
}> = React.memo(({ machine, hintText, isRunning = false, isSetup = false, className = 'w-5 h-5' }) => {
  const kind = resolveMachineVisualKind(machine, hintText);
  const accent = isRunning ? '#16A34A' : isSetup ? '#2563EB' : '#475569';

  switch (kind) {
    case 'LASER':
      // Laser welding chamber with viewing window & optic beam head
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
          <rect x="6" y="7" width="12" height="7" rx="1" fill="#E2E8F0" stroke="#334155" strokeWidth="1.2" />
          <path d="M12 4V11" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="12" cy="11.5" r="1.4" fill={isRunning ? '#22C55E' : '#F59E0B'} />
          <path d="M6 17H18" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="16.5" cy="17" r="1" fill={accent} />
        </svg>
      );

    case 'PUK':
      // Micro-arc PUK welder console + microscope arm
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="13" width="18" height="7" rx="1.5" fill="#F1F5F9" stroke="#1E293B" strokeWidth="1.6" />
          <path d="M8 13V7L13 5" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14.5" cy="5.5" r="2" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.4" />
          <path d="M14.5 7.5L13 11.5" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="7" cy="16.5" r="1.1" fill={accent} />
          <path d="M10.5 16.5H17" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'POLISH':
      // Dual-spindle jewelry polishing lathe + buffing wheels
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="9" width="8" height="8" rx="1.5" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.5" />
          <path d="M5 19H19" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 13H8M16 13H20" stroke="#334155" strokeWidth="1.6" />
          <circle cx="4.5" cy="13" r="2.6" fill="#FEF3C7" stroke={accent} strokeWidth="1.5" />
          <circle cx="19.5" cy="13" r="2.6" fill="#FEF3C7" stroke={accent} strokeWidth="1.5" />
          <circle cx="12" cy="13" r="1.1" fill={accent} />
        </svg>
      );

    case 'CNC_MM':
      // Precision CNC / MM milling spindle frame
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M4 20V5H20V20" stroke="#1E293B" strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="9" y="5" width="6" height="5" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.3" />
          <path d="M12 10V15" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="6" y="16.5" width="12" height="3" rx="0.8" fill="#E2E8F0" stroke="#334155" strokeWidth="1.3" />
        </svg>
      );

    case 'CASTING':
      // Vacuum casting furnace & crucible chamber
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="4" y="9" width="16" height="11" rx="1.5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
          <path d="M7 9V6C7 4.9 9.2 4 12 4C14.8 4 17 4.9 17 6V9" fill="#FFEDD5" stroke="#1E293B" strokeWidth="1.5" />
          <circle cx="12" cy="14" r="2.5" fill="#FDBA74" stroke={accent} strokeWidth="1.4" />
          <path d="M7 18H17" stroke="#64748B" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'WAX_3D':
      // 3D resin/wax printer gantry & vat
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="1.8" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
          <path d="M7 9H17" stroke="#334155" strokeWidth="1.5" />
          <path d="M12 9V13" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <rect x="7" y="14.5" width="10" height="3" rx="0.6" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.2" />
        </svg>
      );

    case 'PLATING':
      // Electroplating bath tank & electrode rail
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M4 9H20V18C20 19.1 19.1 20 18 20H6C4.9 20 4 19.1 4 18V9Z" fill="#E0E7FF" stroke="#1E293B" strokeWidth="1.6" />
          <path d="M3 6H21" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 6V14M12 6V15M16 6V14" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    default:
      // Precision industrial workstation
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="14" rx="2" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
          <rect x="6.5" y="8" width="11" height="5" rx="1" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
          <circle cx="8" cy="16" r="1.1" fill={accent} />
          <path d="M11 16H17.5" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
  }
});
