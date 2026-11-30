import React, { useEffect, useId, useState } from 'react';
import { ObjectFrame } from './ObjectFrame';
import { FactoryObjectBaseProps, OBJECT_TOKENS } from './types';

const RT = OBJECT_TOKENS.runtime;

export function deriveInitials(fullName?: string, explicitInitials?: string): string {
  if (explicitInitials && explicitInitials.trim().length > 0) {
    return explicitInitials.trim().slice(0, 2).toUpperCase();
  }
  if (!fullName) return '--';
  const clean = fullName.replace(/\([^)]*\)/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '--';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** 1. Worker Avatar (real portrait image when valid, crisp initials fallback) */
export const WorkerAvatarObject: React.FC<
  FactoryObjectBaseProps & {
    avatarUrl?: string | null;
    fullName?: string;
    initials?: string;
    workerCode?: string;
    accentColor?: string;
  }
> = ({
  avatarUrl,
  fullName,
  initials,
  workerCode,
  accentColor = '#16A34A',
  ...base
}) => {
  const clipId = useId();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showPhoto = Boolean(avatarUrl && avatarUrl.trim().length > 0 && !imgFailed);
  const resolvedInitials = deriveInitials(fullName, initials);

  return (
    <ObjectFrame
      defaultWidth={44}
      defaultHeight={workerCode ? 56 : 44}
      layer="RUNTIME"
      ariaLabel={base.ariaLabel ?? workerCode ?? fullName ?? 'Worker Avatar'}
      {...base}
    >
      {({ w, h, isDisabled, isEmpty, isActive, isSelected }) => {
        const avatarSize = Math.min(w - 6, workerCode ? h - 18 : h - 6);
        const r = Math.max(8, avatarSize / 2);
        const cx = w / 2;
        const cy = workerCode ? r + 4 : h / 2;
        const ringColor = isDisabled
          ? RT.disabledStroke
          : isSelected
          ? RT.selection
          : isActive
          ? accentColor
          : '#334155';

        return (
          <g>
            {/* Outer status ring */}
            <circle
              cx={cx}
              cy={cy}
              r={r + 2}
              fill="#FFFFFF"
              stroke={ringColor}
              strokeWidth={isSelected || isActive ? 1.8 : 1.3}
              strokeDasharray={isEmpty ? '3 2.5' : undefined}
            />
            {isEmpty ? (
              <circle cx={cx} cy={cy} r={r - 1} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1} strokeDasharray="3 2" />
            ) : showPhoto ? (
              <>
                <defs>
                  <clipPath id={clipId}>
                    <circle cx={cx} cy={cy} r={r - 0.5} />
                  </clipPath>
                </defs>
                <image
                  href={avatarUrl!}
                  x={cx - r}
                  y={cy - r}
                  width={r * 2}
                  height={r * 2}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#${clipId})`}
                  onError={() => setImgFailed(true)}
                />
              </>
            ) : (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r - 0.5}
                  fill={isDisabled ? '#F1F5F9' : '#EFF6FF'}
                />
                <text
                  x={cx}
                  y={cy + 3.5}
                  textAnchor="middle"
                  fontSize={Math.max(8, Math.round(r * 0.68))}
                  fontWeight={700}
                  fill={isDisabled ? RT.disabledText : '#1E3A8A'}
                  fontFamily="var(--font-sans)"
                >
                  {resolvedInitials}
                </text>
              </>
            )}

            {workerCode && (
              <text
                x={cx}
                y={h - 2}
                textAnchor="middle"
                fontSize={8}
                fontWeight={600}
                fill={isDisabled ? RT.disabledText : RT.ink}
                fontFamily="var(--font-mono)"
              >
                {workerCode}
              </text>
            )}
          </g>
        );
      }}
    </ObjectFrame>
  );
};

/** 2. Machine Marker (runtime node badge for machine stations) */
export const MachineMarkerObject: React.FC<
  FactoryObjectBaseProps & {
    machineCode?: string;
    machineShortType?: string;
    statusColor?: string;
  }
> = ({ machineCode, machineShortType, statusColor = '#16A34A', ...base }) => (
  <ObjectFrame
    defaultWidth={52}
    defaultHeight={52}
    layer="RUNTIME"
    ariaLabel={base.ariaLabel ?? machineCode ?? 'Machine Marker'}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty, isActive, isSelected }) => {
      const borderColor = isDisabled
        ? RT.disabledStroke
        : isSelected
        ? RT.selection
        : isActive
        ? statusColor
        : '#334155';
      return (
        <g>
          <rect
            x={2}
            y={2}
            width={w - 4}
            height={h - 4}
            rx={6}
            fill={isDisabled ? RT.disabledFill : '#FFFFFF'}
            stroke={borderColor}
            strokeWidth={isSelected || isActive ? 1.8 : 1.4}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Top-right live state dot (only when active, strictly semantic) */}
          {isActive && !isDisabled && (
            <circle cx={w - 8} cy={8} r={2.8} fill={statusColor} />
          )}
          {/* Minimal crisp gear / spindle mark */}
          <circle
            cx={w / 2}
            cy={h * 0.42}
            r={7}
            fill="#F8FAFC"
            stroke={isDisabled ? RT.disabledStroke : '#475569'}
            strokeWidth={1.3}
          />
          <circle
            cx={w / 2}
            cy={h * 0.42}
            r={2.4}
            fill={isDisabled ? RT.disabledStroke : isActive ? statusColor : '#475569'}
          />
          {(machineCode || machineShortType) && (
            <text
              x={w / 2}
              y={h - 7}
              textAnchor="middle"
              fontSize={7.5}
              fontWeight={600}
              fill={isDisabled ? RT.disabledText : RT.ink}
              fontFamily="var(--font-mono)"
            >
              {machineCode ?? machineShortType}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 3. Empty Seat slot placeholder */
export const EmptySeatObject: React.FC<
  FactoryObjectBaseProps & {
    slotLabel?: string;
  }
> = ({ slotLabel, ...base }) => (
  <ObjectFrame
    defaultWidth={44}
    defaultHeight={44}
    layer="RUNTIME"
    ariaLabel={base.ariaLabel ?? slotLabel ?? 'Empty Seat'}
    {...base}
  >
    {({ w, h, isDisabled, isSelected, isHover }) => {
      const stroke = isDisabled
        ? '#CBD5E1'
        : isSelected
        ? RT.selection
        : isHover
        ? '#3B82F6'
        : '#94A3B8';
      const cx = w / 2;
      const cy = slotLabel ? h * 0.42 : h / 2;
      const r = Math.min(w, h) * 0.34;
      return (
        <g>
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill={isSelected ? '#EFF6FF' : '#FFFFFF'}
            stroke={stroke}
            strokeWidth={1.4}
            strokeDasharray="3.5 2.5"
          />
          <line x1={cx - 4.5} y1={cy} x2={cx + 4.5} y2={cy} stroke={stroke} strokeWidth={1.5} strokeLinecap="round" />
          <line x1={cx} y1={cy - 4.5} x2={cx} y2={cy + 4.5} stroke={stroke} strokeWidth={1.5} strokeLinecap="round" />
          {slotLabel && (
            <text
              x={cx}
              y={h - 3}
              textAnchor="middle"
              fontSize={7}
              fontWeight={500}
              fill={stroke}
              fontFamily="var(--font-mono)"
            >
              {slotLabel}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 4. Bag Counter (numeric WIP count marker, tabular numerals) */
export const BagCounterObject: React.FC<
  FactoryObjectBaseProps & {
    count?: number;
    unitSuffix?: string;
    accentColor?: string;
  }
> = ({ count = 0, unitSuffix = 'B', accentColor = '#0F172A', ...base }) => (
  <ObjectFrame
    defaultWidth={48}
    defaultHeight={24}
    layer="RUNTIME"
    ariaLabel={base.ariaLabel ?? `Bag Counter ${count}`}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty, isActive, isSelected }) => {
      const displayCount = isEmpty ? 0 : count;
      const bg = isDisabled
        ? RT.disabledFill
        : isSelected
        ? RT.selection
        : isActive
        ? '#0F172A'
        : '#FFFFFF';
      const border = isDisabled
        ? RT.disabledStroke
        : isSelected
        ? RT.selection
        : isActive
        ? '#0F172A'
        : accentColor;
      const fg = isDisabled
        ? RT.disabledText
        : isSelected || isActive
        ? '#FFFFFF'
        : RT.ink;
      return (
        <g>
          <rect
            x={1.25}
            y={1.25}
            width={w - 2.5}
            height={h - 2.5}
            rx={4}
            fill={bg}
            stroke={border}
            strokeWidth={1.3}
            strokeDasharray={isEmpty ? '3 2' : undefined}
          />
          <text
            x={w / 2}
            y={h / 2 + 3.5}
            textAnchor="middle"
            fontSize={10}
            fontWeight={700}
            fill={fg}
            fontFamily="var(--font-mono)"
          >
            {displayCount}
            {unitSuffix}
          </text>
        </g>
      );
    }}
  </ObjectFrame>
);

/** 5. Status Marker (MES semantic execution status tag with geometric icon + code) */
export const StatusMarkerObject: React.FC<
  FactoryObjectBaseProps & {
    statusCode?: string;
    statusColor?: string;
  }
> = ({ statusCode = 'ON', statusColor = '#16A34A', ...base }) => (
  <ObjectFrame
    defaultWidth={68}
    defaultHeight={24}
    layer="RUNTIME"
    ariaLabel={base.ariaLabel ?? statusCode}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty }) => {
      const color = isDisabled ? RT.disabledText : isEmpty ? '#94A3B8' : statusColor;
      const label = isEmpty ? 'EMPTY' : statusCode;
      return (
        <g>
          <rect
            x={1.25}
            y={1.25}
            width={w - 2.5}
            height={h - 2.5}
            rx={4}
            fill={isDisabled ? RT.disabledFill : '#FFFFFF'}
            stroke={isDisabled ? RT.disabledStroke : color}
            strokeWidth={1.3}
            strokeDasharray={isEmpty ? '3 2' : undefined}
          />
          {/* Geometric square indicator (distinct from decorative dots) */}
          <rect x={6} y={h / 2 - 3.5} width={7} height={7} rx={1.5} fill={color} />
          <text
            x={18}
            y={h / 2 + 3.5}
            fontSize={9.5}
            fontWeight={700}
            fill={isDisabled ? RT.disabledText : RT.ink}
            fontFamily="var(--font-mono)"
          >
            {label}
          </text>
        </g>
      );
    }}
  </ObjectFrame>
);

/** 6. Worker Runtime Overlay (operator badge anchored onto a Machine station) */
export const WorkerRuntimeOverlayObject: React.FC<
  FactoryObjectBaseProps & {
    avatarUrl?: string | null;
    fullName?: string;
    initials?: string;
    workerCode?: string;
    statusColor?: string;
  }
> = ({
  avatarUrl,
  fullName,
  initials,
  workerCode,
  statusColor = '#16A34A',
  ...base
}) => {
  const clipId = useId();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showPhoto = Boolean(avatarUrl && avatarUrl.trim().length > 0 && !imgFailed);
  const resolvedInitials = deriveInitials(fullName, initials);

  return (
    <ObjectFrame
      defaultWidth={56}
      defaultHeight={56}
      layer="RUNTIME"
      ariaLabel={base.ariaLabel ?? workerCode ?? 'Worker Runtime Overlay'}
      {...base}
    >
      {({ w, h, isDisabled, isEmpty, isActive, isSelected }) => {
        const ring = isDisabled
          ? RT.disabledStroke
          : isSelected
          ? RT.selection
          : isActive
          ? statusColor
          : '#334155';
        const badgeR = 11;
        const bx = w - badgeR - 2;
        const by = badgeR + 2;

        return (
          <g>
            {/* Dashed machine anchor frame illustrating overlay relationship */}
            <rect
              x={2}
              y={8}
              width={w - 12}
              height={h - 10}
              rx={5}
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth={1.1}
              strokeDasharray="3 2.5"
            />
            <circle
              cx={bx}
              cy={by}
              r={badgeR + 1.5}
              fill="#FFFFFF"
              stroke={ring}
              strokeWidth={1.6}
            />
            {isEmpty ? (
              <text
                x={bx}
                y={by + 3.5}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="#94A3B8"
              >
                +
              </text>
            ) : showPhoto ? (
              <>
                <defs>
                  <clipPath id={clipId}>
                    <circle cx={bx} cy={by} r={badgeR - 0.5} />
                  </clipPath>
                </defs>
                <image
                  href={avatarUrl!}
                  x={bx - badgeR}
                  y={by - badgeR}
                  width={badgeR * 2}
                  height={badgeR * 2}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#${clipId})`}
                  onError={() => setImgFailed(true)}
                />
              </>
            ) : (
              <>
                <circle
                  cx={bx}
                  cy={by}
                  r={badgeR - 0.5}
                  fill={isDisabled ? '#F1F5F9' : '#DBEAFE'}
                />
                <text
                  x={bx}
                  y={by + 3}
                  textAnchor="middle"
                  fontSize={8.5}
                  fontWeight={700}
                  fill={isDisabled ? RT.disabledText : '#1E40AF'}
                  fontFamily="var(--font-sans)"
                >
                  {resolvedInitials}
                </text>
              </>
            )}

            {workerCode && !isEmpty && (
              <rect
                x={4}
                y={h - 15}
                width={w - 16}
                height={12}
                rx={2.5}
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth={0.9}
              />
            )}
            {workerCode && !isEmpty && (
              <text
                x={4 + (w - 16) / 2}
                y={h - 6.5}
                textAnchor="middle"
                fontSize={7}
                fontWeight={600}
                fill={isDisabled ? RT.disabledText : RT.ink}
                fontFamily="var(--font-mono)"
              >
                {workerCode}
              </text>
            )}
          </g>
        );
      }}
    </ObjectFrame>
  );
};

/** 7. Transfer Bag (minimal top-down bag pouch token + optional dashed directional vector) */
export const TransferBagObject: React.FC<
  FactoryObjectBaseProps & {
    bagCode?: string;
    quantity?: number;
    showPath?: boolean;
    accentColor?: string;
  }
> = ({
  bagCode,
  quantity,
  showPath = true,
  accentColor = '#EAB308',
  ...base
}) => (
  <ObjectFrame
    defaultWidth={120}
    defaultHeight={42}
    layer="RUNTIME"
    ariaLabel={base.ariaLabel ?? bagCode ?? 'Transfer Bag'}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty, isSelected }) => {
      const stroke = isDisabled ? RT.disabledStroke : isSelected ? RT.selection : accentColor;
      const midY = h / 2;
      const pouchX = showPath ? w / 2 - 12 : w / 2 - 12;
      return (
        <g>
          {showPath && (
            <>
              <circle cx={10} cy={midY} r={3} fill={isDisabled ? '#CBD5E1' : '#FFFFFF'} stroke={stroke} strokeWidth={1.5} />
              <line
                x1={14}
                y1={midY}
                x2={w - 16}
                y2={midY}
                stroke={stroke}
                strokeWidth={1.6}
                strokeDasharray="4 3"
              />
              <path
                d={`M ${w - 18} ${midY - 4} L ${w - 10} ${midY} L ${w - 18} ${midY + 4}`}
                fill="none"
                stroke={stroke}
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
          {/* Minimal Bag pouch icon */}
          <rect
            x={pouchX}
            y={midY - 11}
            width={24}
            height={22}
            rx={4}
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth={1.6}
            strokeDasharray={isEmpty ? '3 2' : undefined}
          />
          {/* Pouch neck tie */}
          <line
            x1={pouchX + 5}
            y1={midY - 5}
            x2={pouchX + 19}
            y2={midY - 5}
            stroke={stroke}
            strokeWidth={1.2}
          />
          {quantity !== undefined && !isEmpty && (
            <text
              x={pouchX + 12}
              y={midY + 6}
              textAnchor="middle"
              fontSize={8.5}
              fontWeight={700}
              fill={isDisabled ? RT.disabledText : RT.ink}
              fontFamily="var(--font-mono)"
            >
              {quantity}
            </text>
          )}
          {bagCode && (
            <text
              x={w / 2}
              y={h - 2}
              textAnchor="middle"
              fontSize={7.5}
              fontWeight={600}
              fill={isDisabled ? RT.disabledText : RT.muted}
              fontFamily="var(--font-mono)"
            >
              {bagCode}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);
