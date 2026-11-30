export type ObjectLayerCategory = 'PHYSICAL' | 'PRODUCTION' | 'RUNTIME';

export type ObjectInteractiveState =
  | 'default'
  | 'hover'
  | 'selected'
  | 'empty'
  | 'active'
  | 'disabled';

export interface FactoryObjectBaseProps {
  /** X coordinate in floorplan space (used in SVG group mode or positioned wrapper) */
  x?: number;
  /** Y coordinate in floorplan space (used in SVG group mode or positioned wrapper) */
  y?: number;
  /** Target width in px (defaults to object's architectural dimension) */
  width?: number;
  /** Target height in px (defaults to object's architectural dimension) */
  height?: number;
  /** Rotation in degrees around object center */
  rotation?: number;
  /** Uniform scale multiplier (default 1) */
  scale?: number;
  /** Interactive visual state independent of underlying geometry */
  state?: ObjectInteractiveState;
  /** When true, renders as an SVG <g> inside an existing <svg> canvas */
  asGroup?: boolean;
  className?: string;
  ariaLabel?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

/**
 * Unified architectural & minimal 2D top-down tokens.
 * Flat vector only: no gradients, no 3D extrusion, no heavy shadows.
 */
export const OBJECT_TOKENS = {
  strokeWidth: {
    hairline: 1,
    standard: 1.4,
    structural: 1.8,
  },
  radius: {
    none: 0,
    xs: 2,
    sm: 4,
    md: 6,
  },
  physical: {
    canvasBg: '#FFFFFF',
    surface: '#F8FAFC',
    surfaceMuted: '#F1F5F9',
    wallFill: '#E2E8F0',
    stroke: '#94A3B8',
    strokeStrong: '#475569',
    label: '#64748B',
    zoneFill: 'rgba(241, 245, 249, 0.55)',
  },
  production: {
    surface: '#FFFFFF',
    surfaceSubtle: '#F8FAFC',
    recess: '#F1F5F9',
    stroke: '#334155',
    strokeMuted: '#94A3B8',
    label: '#334155',
  },
  runtime: {
    ink: '#0F172A',
    muted: '#64748B',
    selection: '#2563EB',
    selectionSoft: '#EFF6FF',
    active: '#16A34A',
    activeSoft: '#DCFCE7',
    hoverStroke: '#3B82F6',
    disabledFill: '#F1F5F9',
    disabledStroke: '#CBD5E1',
    disabledText: '#94A3B8',
  },
} as const;

export interface ResolvedStateVisual {
  opacity: number;
  highlightStroke: string | null;
  highlightDash?: string;
  fillOverride?: string;
  strokeOverride?: string;
}

export function resolveObjectStateVisual(
  state: ObjectInteractiveState = 'default',
  layer: ObjectLayerCategory
): ResolvedStateVisual {
  switch (state) {
    case 'hover':
      return {
        opacity: 1,
        highlightStroke: layer === 'PHYSICAL' ? '#64748B' : '#3B82F6',
      };
    case 'selected':
      return {
        opacity: 1,
        highlightStroke: '#2563EB',
      };
    case 'active':
      return {
        opacity: 1,
        highlightStroke: layer === 'PHYSICAL' ? '#475569' : '#16A34A',
      };
    case 'empty':
      return {
        opacity: layer === 'RUNTIME' ? 0.92 : 0.72,
        highlightStroke: '#94A3B8',
        highlightDash: '4 3',
      };
    case 'disabled':
      return {
        opacity: 0.42,
        highlightStroke: '#CBD5E1',
        fillOverride: '#F1F5F9',
        strokeOverride: '#CBD5E1',
      };
    default:
      return {
        opacity: 1,
        highlightStroke: null,
      };
  }
}

export interface ObjectCatalogItem {
  id: string;
  name: string;
  layer: ObjectLayerCategory;
  defaultWidth: number;
  defaultHeight: number;
  summary: string;
}
