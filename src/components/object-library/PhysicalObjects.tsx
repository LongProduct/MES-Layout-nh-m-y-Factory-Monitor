import React from 'react';
import { ObjectFrame } from './ObjectFrame';
import { FactoryObjectBaseProps, OBJECT_TOKENS } from './types';

const P = OBJECT_TOKENS.physical;

/** 1. Structural Wall segment (top-down architectural partition) */
export const WallObject: React.FC<
  FactoryObjectBaseProps & {
    variant?: 'EXTERIOR' | 'PARTITION';
  }
> = ({ variant = 'EXTERIOR', ...base }) => (
  <ObjectFrame
    defaultWidth={120}
    defaultHeight={12}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Wall'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : variant === 'EXTERIOR' ? P.strokeStrong : P.stroke;
      const fill = isDisabled ? '#F1F5F9' : variant === 'EXTERIOR' ? '#CBD5E1' : P.wallFill;
      return (
        <g>
          <rect
            x={0.75}
            y={0.75}
            width={Math.max(2, w - 1.5)}
            height={Math.max(2, h - 1.5)}
            rx={1.5}
            fill={fill}
            stroke={stroke}
            strokeWidth={1.3}
          />
          {variant === 'EXTERIOR' && h >= 8 && (
            <line
              x1={4}
              y1={h / 2}
              x2={Math.max(4, w - 4)}
              y2={h / 2}
              stroke="#FFFFFF"
              strokeWidth={1}
              strokeOpacity={0.65}
            />
          )}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 2. Architectural Swing Door (leaf + 90-degree dashed swing arc) */
export const DoorObject: React.FC<
  FactoryObjectBaseProps & {
    isDouble?: boolean;
  }
> = ({ isDouble = false, ...base }) => (
  <ObjectFrame
    defaultWidth={56}
    defaultHeight={56}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Door'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.strokeStrong;
      const arcStroke = isDisabled ? '#CBD5E1' : P.stroke;
      if (isDouble) {
        const half = w / 2;
        const r = Math.min(half - 4, h - 8);
        return (
          <g>
            {/* Threshold line */}
            <line x1={2} y1={h - 4} x2={w - 2} y2={h - 4} stroke={arcStroke} strokeWidth={1} strokeDasharray="3 3" />
            {/* Left & Right leaves */}
            <line x1={4} y1={h - 4} x2={4} y2={h - 4 - r} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <line x1={w - 4} y1={h - 4} x2={w - 4} y2={h - 4 - r} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            {/* Left & Right swing arcs */}
            <path
              d={`M 4 ${h - 4 - r} A ${r} ${r} 0 0 1 ${4 + r} ${h - 4}`}
              fill="none"
              stroke={arcStroke}
              strokeWidth={1}
              strokeDasharray="3 2.5"
            />
            <path
              d={`M ${w - 4} ${h - 4 - r} A ${r} ${r} 0 0 0 ${w - 4 - r} ${h - 4}`}
              fill="none"
              stroke={arcStroke}
              strokeWidth={1}
              strokeDasharray="3 2.5"
            />
          </g>
        );
      }

      const r = Math.min(w - 8, h - 8);
      const hingeX = 4;
      const hingeY = h - 4;
      return (
        <g>
          <line x1={hingeX} y1={hingeY} x2={hingeX + r} y2={hingeY} stroke={arcStroke} strokeWidth={1} strokeDasharray="3 3" />
          <line x1={hingeX} y1={hingeY} x2={hingeX} y2={hingeY - r} stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
          <path
            d={`M ${hingeX} ${hingeY - r} A ${r} ${r} 0 0 1 ${hingeX + r} ${hingeY}`}
            fill="none"
            stroke={arcStroke}
            strokeWidth={1.1}
            strokeDasharray="3 2.5"
          />
          <circle cx={hingeX} cy={hingeY} r={1.8} fill={stroke} />
        </g>
      );
    }}
  </ObjectFrame>
);

/** 3. Structural Building Column */
export const ColumnObject: React.FC<FactoryObjectBaseProps> = (base) => (
  <ObjectFrame
    defaultWidth={26}
    defaultHeight={26}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Column'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.strokeStrong;
      const fill = isDisabled ? '#F1F5F9' : '#CBD5E1';
      return (
        <g>
          <rect
            x={1.5}
            y={1.5}
            width={Math.max(4, w - 3)}
            height={Math.max(4, h - 3)}
            rx={2}
            fill={fill}
            stroke={stroke}
            strokeWidth={1.4}
          />
          <line x1={4} y1={4} x2={w - 4} y2={h - 4} stroke={stroke} strokeWidth={0.9} strokeOpacity={0.55} />
          <line x1={w - 4} y1={4} x2={4} y2={h - 4} stroke={stroke} strokeWidth={0.9} strokeOpacity={0.55} />
        </g>
      );
    }}
  </ObjectFrame>
);

/** 4. Top-down Architectural Stairs */
export const StairsObject: React.FC<
  FactoryObjectBaseProps & {
    steps?: number;
  }
> = ({ steps = 7, ...base }) => (
  <ObjectFrame
    defaultWidth={96}
    defaultHeight={60}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Stairs'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.stroke;
      const strong = isDisabled ? '#CBD5E1' : P.strokeStrong;
      const count = Math.max(3, Math.min(12, steps));
      const pad = 4;
      const innerW = w - pad * 2;
      const stepW = innerW / count;
      return (
        <g>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={3}
            fill={P.surface}
            stroke={strong}
            strokeWidth={1.3}
          />
          {Array.from({ length: count - 1 }).map((_, idx) => {
            const tx = pad + stepW * (idx + 1);
            return (
              <line
                key={idx}
                x1={tx}
                y1={4}
                x2={tx}
                y2={h - 4}
                stroke={stroke}
                strokeWidth={1}
              />
            );
          })}
          {/* Directional travel arrow */}
          <line x1={pad + 6} y1={h / 2} x2={w - pad - 8} y2={h / 2} stroke={strong} strokeWidth={1.4} strokeLinecap="round" />
          <path
            d={`M ${w - pad - 13} ${h / 2 - 4} L ${w - pad - 7} ${h / 2} L ${w - pad - 13} ${h / 2 + 4}`}
            fill="none"
            stroke={strong}
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }}
  </ObjectFrame>
);

/** 5. Top-down Elevator Shaft */
export const ElevatorObject: React.FC<
  FactoryObjectBaseProps & {
    label?: string;
  }
> = ({ label, ...base }) => (
  <ObjectFrame
    defaultWidth={68}
    defaultHeight={68}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Elevator'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.strokeStrong;
      const subtle = isDisabled ? '#CBD5E1' : P.stroke;
      return (
        <g>
          <rect
            x={1.5}
            y={1.5}
            width={w - 3}
            height={h - 3}
            rx={3}
            fill={P.surfaceMuted}
            stroke={stroke}
            strokeWidth={1.6}
          />
          <rect
            x={6}
            y={6}
            width={w - 12}
            height={h - 12}
            rx={2}
            fill={P.canvasBg}
            stroke={subtle}
            strokeWidth={1}
          />
          <line x1={6} y1={6} x2={w - 6} y2={h - 6} stroke={subtle} strokeWidth={1} />
          <line x1={w - 6} y1={6} x2={6} y2={h - 6} stroke={subtle} strokeWidth={1} />
          {/* Door threshold */}
          <line x1={w * 0.25} y1={h - 2} x2={w * 0.75} y2={h - 2} stroke="#FFFFFF" strokeWidth={2.5} />
          <line x1={w * 0.28} y1={h - 2} x2={w * 0.72} y2={h - 2} stroke={stroke} strokeWidth={1} strokeDasharray="3 2" />
          {label && (
            <text
              x={w / 2}
              y={h / 2 + 3}
              textAnchor="middle"
              fontSize={9}
              fontWeight={600}
              fill={P.label}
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

/** 6. Top-down Wash Basin counter */
export const WashBasinObject: React.FC<
  FactoryObjectBaseProps & {
    basinCount?: 1 | 2;
  }
> = ({ basinCount = 2, ...base }) => (
  <ObjectFrame
    defaultWidth={96}
    defaultHeight={42}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Wash Basin'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.strokeStrong;
      const subtle = isDisabled ? '#CBD5E1' : P.stroke;
      const count = basinCount === 1 ? 1 : 2;
      const gap = 8;
      const basinW = (w - gap * (count + 1)) / count;
      const basinH = h - 14;
      return (
        <g>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={3}
            fill={P.surface}
            stroke={stroke}
            strokeWidth={1.3}
          />
          {Array.from({ length: count }).map((_, idx) => {
            const bx = gap + idx * (basinW + gap);
            const by = 7;
            const cx = bx + basinW / 2;
            const cy = by + basinH / 2;
            return (
              <g key={idx}>
                <rect
                  x={bx}
                  y={by}
                  width={basinW}
                  height={basinH}
                  rx={4}
                  fill="#FFFFFF"
                  stroke={subtle}
                  strokeWidth={1.1}
                />
                <circle cx={cx} cy={cy + 1.5} r={2.2} fill="none" stroke={subtle} strokeWidth={1} />
                <line x1={cx} y1={by - 3} x2={cx} y2={by + 4} stroke={stroke} strokeWidth={1.5} strokeLinecap="round" />
              </g>
            );
          })}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 7. Minimal Storage Cabinet / Locker bank */
export const CabinetObject: React.FC<
  FactoryObjectBaseProps & {
    compartments?: number;
  }
> = ({ compartments = 3, ...base }) => (
  <ObjectFrame
    defaultWidth={96}
    defaultHeight={34}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Cabinet'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.strokeStrong;
      const subtle = isDisabled ? '#CBD5E1' : P.stroke;
      const count = Math.max(1, Math.min(6, compartments));
      const slotW = (w - 4) / count;
      return (
        <g>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={2.5}
            fill={P.surfaceMuted}
            stroke={stroke}
            strokeWidth={1.3}
          />
          {Array.from({ length: count }).map((_, idx) => {
            const sx = 2 + idx * slotW;
            return (
              <g key={idx}>
                {idx > 0 && (
                  <line x1={sx} y1={2} x2={sx} y2={h - 2} stroke={subtle} strokeWidth={1} />
                )}
                {/* Minimal handle notch on front edge */}
                <line
                  x1={sx + slotW * 0.35}
                  y1={h - 5}
                  x2={sx + slotW * 0.65}
                  y2={h - 5}
                  stroke={stroke}
                  strokeWidth={1.4}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>
      );
    }}
  </ObjectFrame>
);

/** 8. Aisle Walkway corridor */
export const WalkwayObject: React.FC<
  FactoryObjectBaseProps & {
    direction?: 'RIGHT' | 'LEFT';
  }
> = ({ direction = 'RIGHT', ...base }) => (
  <ObjectFrame
    defaultWidth={140}
    defaultHeight={38}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? 'Walkway'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.stroke;
      const arrowX1 = direction === 'RIGHT' ? 18 : w - 18;
      const arrowX2 = direction === 'RIGHT' ? w - 18 : 18;
      const tipDir = direction === 'RIGHT' ? -6 : 6;
      return (
        <g>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={2}
            fill="#F8FAFC"
          />
          <line x1={2} y1={2} x2={w - 2} y2={2} stroke={stroke} strokeWidth={1} strokeDasharray="5 4" />
          <line x1={2} y1={h - 2} x2={w - 2} y2={h - 2} stroke={stroke} strokeWidth={1} strokeDasharray="5 4" />
          <line x1={arrowX1} y1={h / 2} x2={arrowX2} y2={h / 2} stroke={stroke} strokeWidth={1.2} strokeDasharray="4 3" />
          <path
            d={`M ${arrowX2 + tipDir} ${h / 2 - 4} L ${arrowX2} ${h / 2} L ${arrowX2 + tipDir} ${h / 2 + 4}`}
            fill="none"
            stroke={stroke}
            strokeWidth={1.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }}
  </ObjectFrame>
);

/** 9. Background Zone boundary */
export const ZoneObject: React.FC<
  FactoryObjectBaseProps & {
    zoneLabel?: string;
    tintColor?: string;
  }
> = ({ zoneLabel, tintColor, ...base }) => (
  <ObjectFrame
    defaultWidth={160}
    defaultHeight={96}
    layer="PHYSICAL"
    ariaLabel={base.ariaLabel ?? zoneLabel ?? 'Zone'}
    {...base}
  >
    {({ w, h, isDisabled }) => {
      const stroke = isDisabled ? '#CBD5E1' : P.stroke;
      const fill = isDisabled ? '#F8FAFC' : tintColor ?? P.zoneFill;
      return (
        <g>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={5}
            fill={fill}
            stroke={stroke}
            strokeWidth={1.2}
            strokeDasharray="6 4"
          />
          {zoneLabel && (
            <text
              x={10}
              y={16}
              fontSize={10}
              fontWeight={600}
              fill={isDisabled ? '#94A3B8' : P.label}
              fontFamily="var(--font-sans)"
            >
              {zoneLabel}
            </text>
          )}
        </g>
      );
    }}
  </ObjectFrame>
);
