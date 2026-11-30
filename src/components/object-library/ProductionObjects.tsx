import React from 'react';
import { ObjectFrame } from './ObjectFrame';
import { FactoryObjectBaseProps, OBJECT_TOKENS } from './types';

const PR = OBJECT_TOKENS.production;

/** 1. Single Workbench (1-sided precision craft bench) */
export const SingleWorkbenchObject: React.FC<
  FactoryObjectBaseProps & {
    slotCount?: number;
    label?: string;
  }
> = ({ slotCount = 2, label, ...base }) => (
  <ObjectFrame
    defaultWidth={108}
    defaultHeight={48}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? label ?? 'Single Workbench'}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const slots = Math.max(1, Math.min(4, slotCount));
      const pad = 6;
      const slotW = (w - pad * (slots + 1)) / slots;
      return (
        <g>
          <rect
            x={1.25}
            y={1.25}
            width={w - 2.5}
            height={h - 2.5}
            rx={4}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.4}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Rear tool ledge */}
          <line x1={3} y1={10} x2={w - 3} y2={10} stroke={subtle} strokeWidth={1} />
          {/* Work mat bays */}
          {Array.from({ length: slots }).map((_, idx) => {
            const sx = pad + idx * (slotW + pad);
            return (
              <rect
                key={idx}
                x={sx}
                y={15}
                width={slotW}
                height={h - 21}
                rx={2.5}
                fill={PR.recess}
                stroke={subtle}
                strokeWidth={1}
              />
            );
          })}
          {label && (
            <text
              x={w / 2}
              y={8}
              textAnchor="middle"
              fontSize={7.5}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-mono)"
            >
              {label}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 2. Double Workbench (back-to-back 2-sided operator bench) */
export const DoubleWorkbenchObject: React.FC<
  FactoryObjectBaseProps & {
    slotCount?: number;
    label?: string;
  }
> = ({ slotCount = 2, label, ...base }) => (
  <ObjectFrame
    defaultWidth={116}
    defaultHeight={88}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? label ?? 'Double Workbench'}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const slots = Math.max(1, Math.min(4, slotCount));
      const pad = 7;
      const slotW = (w - pad * (slots + 1)) / slots;
      const bayH = (h - 24) / 2;
      return (
        <g>
          <rect
            x={1.25}
            y={1.25}
            width={w - 2.5}
            height={h - 2.5}
            rx={4}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.4}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Center spine divider */}
          <line x1={3} y1={h / 2} x2={w - 3} y2={h / 2} stroke={stroke} strokeWidth={1.3} />
          {Array.from({ length: slots }).map((_, idx) => {
            const sx = pad + idx * (slotW + pad);
            return (
              <g key={idx}>
                <rect
                  x={sx}
                  y={7}
                  width={slotW}
                  height={bayH}
                  rx={2.5}
                  fill={PR.recess}
                  stroke={subtle}
                  strokeWidth={1}
                />
                <rect
                  x={sx}
                  y={h / 2 + 5}
                  width={slotW}
                  height={bayH}
                  rx={2.5}
                  fill={PR.recess}
                  stroke={subtle}
                  strokeWidth={1}
                />
              </g>
            );
          })}
          {label && (
            <rect
              x={w / 2 - 22}
              y={h / 2 - 6}
              width={44}
              height={12}
              rx={2}
              fill="#FFFFFF"
              stroke={subtle}
              strokeWidth={0.8}
            />
          )}
          {label && (
            <text
              x={w / 2}
              y={h / 2 + 3}
              textAnchor="middle"
              fontSize={7.5}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-mono)"
            >
              {label}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 3. Assembly / Sorting Bench */
export const AssemblyBenchObject: React.FC<
  FactoryObjectBaseProps & {
    bays?: number;
    label?: string;
  }
> = ({ bays = 3, label, ...base }) => (
  <ObjectFrame
    defaultWidth={136}
    defaultHeight={64}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? label ?? 'Assembly Bench'}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const count = Math.max(2, Math.min(5, bays));
      const bayW = (w - 16) / count;
      return (
        <g>
          <rect
            x={1.25}
            y={1.25}
            width={w - 2.5}
            height={h - 2.5}
            rx={4}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.4}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Inner pass-through staging zone */}
          <rect
            x={7}
            y={8}
            width={w - 14}
            height={h - 16}
            rx={2.5}
            fill={PR.surfaceSubtle}
            stroke={subtle}
            strokeWidth={1}
          />
          {Array.from({ length: count - 1 }).map((_, idx) => {
            const dx = 8 + bayW * (idx + 1);
            return (
              <line
                key={idx}
                x1={dx}
                y1={10}
                x2={dx}
                y2={h - 10}
                stroke={subtle}
                strokeWidth={1}
                strokeDasharray="3 2"
              />
            );
          })}
          {label && (
            <text
              x={w / 2}
              y={h / 2 + 3}
              textAnchor="middle"
              fontSize={8.5}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-sans)"
            >
              {label}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 4. Laser Machine (top-down enclosed optical welding/marking station) */
export const LaserMachineObject: React.FC<
  FactoryObjectBaseProps & {
    machineCode?: string;
  }
> = ({ machineCode, ...base }) => (
  <ObjectFrame
    defaultWidth={62}
    defaultHeight={62}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? machineCode ?? 'Laser Machine'}
    {...base}
  >
    {({ w, h, isDisabled, isActive, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const opticAccent = isDisabled ? '#CBD5E1' : isActive ? '#16A34A' : '#475569';
      const cx = w / 2;
      const cy = h * 0.44;
      return (
        <g>
          <rect
            x={1.5}
            y={1.5}
            width={w - 3}
            height={h - 3}
            rx={5}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.5}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Chamber viewing window */}
          <rect
            x={9}
            y={8}
            width={w - 18}
            height={h * 0.56}
            rx={3}
            fill={PR.recess}
            stroke={subtle}
            strokeWidth={1.1}
          />
          {/* Optical crosshair */}
          <circle cx={cx} cy={cy} r={6} fill="#FFFFFF" stroke={opticAccent} strokeWidth={1.2} />
          <circle cx={cx} cy={cy} r={1.8} fill={opticAccent} />
          <line x1={cx - 9} y1={cy} x2={cx - 4} y2={cy} stroke={subtle} strokeWidth={1} />
          <line x1={cx + 4} y1={cy} x2={cx + 9} y2={cy} stroke={subtle} strokeWidth={1} />
          {/* Front control bar */}
          <line x1={12} y1={h - 10} x2={w - 12} y2={h - 10} stroke={subtle} strokeWidth={1.4} strokeLinecap="round" />
          {machineCode && (
            <text
              x={w / 2}
              y={h - 4}
              textAnchor="middle"
              fontSize={7}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-mono)"
            >
              {machineCode}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 5. PUK Machine (top-down micro-arc welder + binocular microscope) */
export const PUKMachineObject: React.FC<
  FactoryObjectBaseProps & {
    machineCode?: string;
  }
> = ({ machineCode, ...base }) => (
  <ObjectFrame
    defaultWidth={56}
    defaultHeight={56}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? machineCode ?? 'PUK Machine'}
    {...base}
  >
    {({ w, h, isDisabled, isActive, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const probeColor = isDisabled ? '#CBD5E1' : isActive ? '#16A34A' : '#475569';
      const cx = w / 2;
      return (
        <g>
          <rect
            x={1.5}
            y={1.5}
            width={w - 3}
            height={h - 3}
            rx={5}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.5}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Rear power console */}
          <rect x={8} y={6} width={w - 16} height={14} rx={2} fill={PR.recess} stroke={subtle} strokeWidth={1} />
          {/* Microscope arm & twin eyepieces */}
          <line x1={cx} y1={20} x2={cx} y2={30} stroke={stroke} strokeWidth={2} />
          <circle cx={cx - 5.5} cy={33} r={4} fill="#FFFFFF" stroke={stroke} strokeWidth={1.3} />
          <circle cx={cx + 5.5} cy={33} r={4} fill="#FFFFFF" stroke={stroke} strokeWidth={1.3} />
          {/* Micro-arc stage point */}
          <circle cx={cx} cy={43} r={2.2} fill={probeColor} />
          {machineCode && (
            <text
              x={cx}
              y={h - 3.5}
              textAnchor="middle"
              fontSize={7}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-mono)"
            >
              {machineCode}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 6. Polishing Machine (top-down dual-spindle buffing station) */
export const PolishingMachineObject: React.FC<
  FactoryObjectBaseProps & {
    machineCode?: string;
  }
> = ({ machineCode, ...base }) => (
  <ObjectFrame
    defaultWidth={76}
    defaultHeight={50}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? machineCode ?? 'Polishing Machine'}
    {...base}
  >
    {({ w, h, isDisabled, isActive, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const wheelStroke = isDisabled ? '#CBD5E1' : isActive ? '#16A34A' : stroke;
      const cy = h / 2 - (machineCode ? 2 : 0);
      return (
        <g>
          <rect
            x={1.5}
            y={1.5}
            width={w - 3}
            height={h - 3}
            rx={4.5}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.5}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Left & right dust shroud bays */}
          <rect x={6} y={7} width={18} height={h - 16} rx={2.5} fill={PR.recess} stroke={subtle} strokeWidth={1} />
          <rect x={w - 24} y={7} width={18} height={h - 16} rx={2.5} fill={PR.recess} stroke={subtle} strokeWidth={1} />
          {/* Center motor block & spindle shaft */}
          <rect x={w / 2 - 10} y={cy - 9} width={20} height={18} rx={2.5} fill="#FFFFFF" stroke={stroke} strokeWidth={1.2} />
          <line x1={15} y1={cy} x2={w - 15} y2={cy} stroke={stroke} strokeWidth={1.4} />
          {/* Twin buffing wheels */}
          <circle cx={15} cy={cy} r={6.5} fill="#FFFFFF" stroke={wheelStroke} strokeWidth={1.4} />
          <circle cx={w - 15} cy={cy} r={6.5} fill="#FFFFFF" stroke={wheelStroke} strokeWidth={1.4} />
          {machineCode && (
            <text
              x={w / 2}
              y={h - 3.5}
              textAnchor="middle"
              fontSize={7}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-mono)"
            >
              {machineCode}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 7. Casting Machine (top-down vacuum casting furnace & crucible hatch) */
export const CastingMachineObject: React.FC<
  FactoryObjectBaseProps & {
    machineCode?: string;
  }
> = ({ machineCode, ...base }) => (
  <ObjectFrame
    defaultWidth={66}
    defaultHeight={66}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? machineCode ?? 'Casting Machine'}
    {...base}
  >
    {({ w, h, isDisabled, isActive, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const ringColor = isDisabled ? '#CBD5E1' : isActive ? '#D97706' : stroke;
      const cx = w / 2;
      const cy = h * 0.45;
      return (
        <g>
          <rect
            x={1.5}
            y={1.5}
            width={w - 3}
            height={h - 3}
            rx={5}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.5}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Vacuum chamber ring */}
          <circle cx={cx} cy={cy} r={14} fill={PR.recess} stroke={subtle} strokeWidth={1.1} />
          <circle cx={cx} cy={cy} r={8.5} fill="#FFFFFF" stroke={ringColor} strokeWidth={1.4} />
          <circle cx={cx} cy={cy} r={2.5} fill={ringColor} />
          {/* Control gauge ticks */}
          <circle cx={12} cy={h - 11} r={2.5} fill="#FFFFFF" stroke={subtle} strokeWidth={1} />
          <line x1={18} y1={h - 11} x2={w - 10} y2={h - 11} stroke={subtle} strokeWidth={1.3} strokeLinecap="round" />
          {machineCode && (
            <text
              x={cx}
              y={h - 3.5}
              textAnchor="middle"
              fontSize={7}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-mono)"
            >
              {machineCode}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 8. Supervisor Desk (team lead desk + monitor + chair outline) */
export const SupervisorDeskObject: React.FC<
  FactoryObjectBaseProps & {
    label?: string;
  }
> = ({ label, ...base }) => (
  <ObjectFrame
    defaultWidth={104}
    defaultHeight={58}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? label ?? 'Supervisor Desk'}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      return (
        <g>
          {/* Desk top */}
          <rect
            x={1.5}
            y={1.5}
            width={w - 3}
            height={h - 16}
            rx={4}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.5}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {/* Monitor footprint */}
          <rect x={w / 2 - 16} y={7} width={32} height={7} rx={1.5} fill={PR.recess} stroke={subtle} strokeWidth={1} />
          {/* Document tray */}
          <rect x={8} y={10} width={18} height={22} rx={2} fill={PR.recess} stroke={subtle} strokeWidth={1} />
          {/* Top-down chair silhouette */}
          <path
            d={`M ${w / 2 - 12} ${h - 12} Q ${w / 2} ${h - 2} ${w / 2 + 12} ${h - 12}`}
            fill={PR.recess}
            stroke={stroke}
            strokeWidth={1.2}
          />
          {label && (
            <text
              x={w / 2 + 10}
              y={29}
              textAnchor="middle"
              fontSize={7.5}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : PR.label}
              fontFamily="var(--font-sans)"
            >
              {label}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 9. Bag Storage Rack (slotted WIP jewelry bag shelf) */
export const BagStorageRackObject: React.FC<
  FactoryObjectBaseProps & {
    slots?: number;
    occupiedSlots?: number;
  }
> = ({ slots = 6, occupiedSlots = 3, ...base }) => (
  <ObjectFrame
    defaultWidth={108}
    defaultHeight={38}
    layer="PRODUCTION"
    ariaLabel={base.ariaLabel ?? 'Bag Storage Rack'}
    {...base}
  >
    {({ w, h, isDisabled, isEmpty }) => {
      const stroke = isDisabled ? '#CBD5E1' : PR.stroke;
      const subtle = isDisabled ? '#E2E8F0' : PR.strokeMuted;
      const count = Math.max(2, Math.min(8, slots));
      const filled = isEmpty ? 0 : Math.max(0, Math.min(count, occupiedSlots));
      const pad = 5;
      const cellW = (w - pad * 2) / count;
      return (
        <g>
          <rect
            x={1.25}
            y={1.25}
            width={w - 2.5}
            height={h - 2.5}
            rx={3.5}
            fill={isDisabled ? '#F8FAFC' : PR.surface}
            stroke={stroke}
            strokeWidth={1.4}
            strokeDasharray={isEmpty ? '4 3' : undefined}
          />
          {Array.from({ length: count }).map((_, idx) => {
            const cx = pad + idx * cellW;
            const isOccupied = idx < filled && !isDisabled;
            return (
              <g key={idx}>
                <rect
                  x={cx + 1.5}
                  y={6}
                  width={Math.max(4, cellW - 3)}
                  height={h - 12}
                  rx={1.8}
                  fill={isOccupied ? '#E2E8F0' : '#FFFFFF'}
                  stroke={subtle}
                  strokeWidth={1}
                />
                {isOccupied && (
                  <line
                    x1={cx + 3.5}
                    y1={h / 2}
                    x2={cx + cellW - 3.5}
                    y2={h / 2}
                    stroke={stroke}
                    strokeWidth={1.3}
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
        </g>
      );
    }}
  </ObjectFrame>
);
