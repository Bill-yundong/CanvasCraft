import type { Point, Layer, BoundingBox } from '@/types';

export const pointInRectangle = (px: number, py: number, x: number, y: number, width: number, height: number): boolean => {
  return px >= x && px <= x + width && py >= y && py <= y + height;
};

export const pointInEllipse = (px: number, py: number, cx: number, cy: number, rx: number, ry: number): boolean => {
  const dx = px - cx;
  const dy = py - cy;
  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
};

export const pointInLayer = (point: Point, layer: Layer): boolean => {
  if (!layer.visible || layer.locked) return false;

  const { x, y, width, height, type } = layer;

  switch (type) {
    case 'ellipse':
      return pointInEllipse(point.x, point.y, x + width / 2, y + height / 2, width / 2, height / 2);
    case 'line':
      return pointNearLine(point.x, point.y, x, y, x + width, y + height, 8);
    default:
      return pointInRectangle(point.x, point.y, x, y, width, height);
  }
};

export const pointNearLine = (
  px: number, py: number,
  x1: number, y1: number,
  x2: number, y2: number,
  threshold: number
): boolean => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  
  if (len === 0) {
    const dist = Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
    return dist <= threshold;
  }

  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (len * len)));
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  
  const dist = Math.sqrt((px - closestX) ** 2 + (py - closestY) ** 2);
  return dist <= threshold;
};

export const getLayerAtPoint = (layers: Layer[], point: Point): Layer | null => {
  const visibleLayers = layers.filter(layer => layer.visible && !layer.locked);
  const sortedLayers = [...visibleLayers].sort((a, b) => b.zIndex - a.zIndex);

  for (const layer of sortedLayers) {
    if (pointInLayer(point, layer)) {
      return layer;
    }
  }
  return null;
};

export const getBoundingBox = (layer: Layer): BoundingBox => {
  return {
    x: layer.x,
    y: layer.y,
    width: layer.width,
    height: layer.height,
  };
};

export const normalizeRect = (x1: number, y1: number, x2: number, y2: number): { x: number; y: number; width: number; height: number } => {
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const width = Math.abs(x2 - x1);
  const height = Math.abs(y2 - y1);
  return { x, y, width, height };
};

export const screenToCanvas = (
  screenX: number,
  screenY: number,
  canvasWidth: number,
  canvasHeight: number,
  zoom: number,
  panX: number,
  panY: number
): Point => {
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;
  
  return {
    x: (screenX - centerX - panX) / zoom + centerX,
    y: (screenY - centerY - panY) / zoom + centerY,
  };
};

export const canvasToScreen = (
  canvasX: number,
  canvasY: number,
  canvasWidth: number,
  canvasHeight: number,
  zoom: number,
  panX: number,
  panY: number
): Point => {
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;
  
  return {
    x: (canvasX - centerX) * zoom + centerX + panX,
    y: (canvasY - centerY) * zoom + centerY + panY,
  };
};
