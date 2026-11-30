import React from 'react';
import {
  FactoryObjectBaseProps,
  ObjectLayerCategory,
  resolveObjectStateVisual,
} from './types';

interface ObjectFrameProps extends FactoryObjectBaseProps {
  defaultWidth: number;
  defaultHeight: number;
  layer: ObjectLayerCategory;
  children: (ctx: {
    w: number;
    h: number;
    state: NonNullable<FactoryObjectBaseProps['state']>;
    isDisabled: boolean;
    isEmpty: boolean;
    isActive: boolean;
    isSelected: boolean;
    isHover: boolean;
  }) => React.ReactNode;
}

/**
 * Shared transform & crisp SVG container for every Factory Map Object.
 * Guarantees crisp vector scaling, position, size, rotation, scale, and state outlines
 * both standalone (<svg>) and inside a unified Workcenter map (<g>).
 */
export const ObjectFrame: React.FC<ObjectFrameProps> = ({
  x = 0,
  y = 0,
  width,
  height,
  rotation = 0,
  scale = 1,
  state = 'default',
  asGroup = false,
  layer,
  className = '',
  ariaLabel,
  onClick,
  onMouseEnter,
  onMouseLeave,
  defaultWidth,
  defaultHeight,
  children,
}) => {
  const w = Math.max(8, width ?? defaultWidth);
  const h = Math.max(8, height ?? defaultHeight);
  const safeScale = Math.max(0.25, scale);
  const stateVisual = resolveObjectStateVisual(state, layer);

  const cx = w / 2;
  const cy = h / 2;
  const isInteractive = Boolean(onClick);

  const innerContent = (
    <>
      {children({
        w,
        h,
        state,
        isDisabled: state === 'disabled',
        isEmpty: state === 'empty',
        isActive: state === 'active',
        isSelected: state === 'selected',
        isHover: state === 'hover',
      })}

      {/* Minimal selection / hover / active frame overlay */}
      {stateVisual.highlightStroke && (
        <rect
          x={1}
          y={1}
          width={Math.max(1, w - 2)}
          height={Math.max(1, h - 2)}
          rx={layer === 'RUNTIME' ? 6 : 3}
          fill="none"
          stroke={stateVisual.highlightStroke}
          strokeWidth={state === 'selected' ? 1.8 : 1.25}
          strokeDasharray={stateVisual.highlightDash}
          pointerEvents="none"
        />
      )}
    </>
  );

  if (asGroup) {
    const groupTransform = [
      `translate(${x}, ${y})`,
      rotation !== 0 ? `rotate(${rotation}, ${cx}, ${cy})` : '',
      safeScale !== 1 ? `translate(${cx}, ${cy}) scale(${safeScale}) translate(${-cx}, ${-cy})` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <g
        transform={groupTransform}
        opacity={stateVisual.opacity}
        className={`${isInteractive ? 'cursor-pointer' : ''} ${className}`}
        aria-label={ariaLabel}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {innerContent}
      </g>
    );
  }

  // Standalone crisp SVG: viewBox stays architectural (0 0 w h) while rendered pixels scale cleanly
  const renderedW = Math.round(w * safeScale * 100) / 100;
  const renderedH = Math.round(h * safeScale * 100) / 100;
  const paddingPad = 4; // small margin so rotation / selection strokes never clip

  return (
    <svg
      width={renderedW + paddingPad * 2}
      height={renderedH + paddingPad * 2}
      viewBox={`${-paddingPad} ${-paddingPad} ${w + paddingPad * 2} ${h + paddingPad * 2}`}
      fill="none"
      shapeRendering="geometricPrecision"
      className={`inline-block shrink-0 overflow-visible select-none ${
        isInteractive ? 'cursor-pointer' : ''
      } ${className}`}
      style={{
        opacity: stateVisual.opacity,
        ...(x !== 0 || y !== 0 ? { transform: `translate(${x}px, ${y}px)` } : undefined),
      }}
      role={isInteractive ? 'button' : 'img'}
      aria-label={ariaLabel}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <g transform={rotation !== 0 ? `rotate(${rotation}, ${cx}, ${cy})` : undefined}>
        {innerContent}
      </g>
    </svg>
  );
};
