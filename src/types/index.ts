export type LayerType = 'rectangle' | 'ellipse' | 'text' | 'image' | 'line';

export interface Layer {
  id: string;
  type: LayerType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  borderRadius: number;
  textContent?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  textAlign?: 'left' | 'center' | 'right';
  imageUrl?: string;
}

export interface CanvasState {
  width: number;
  height: number;
  backgroundColor: string;
  layers: Layer[];
  selectedLayerId: string | null;
  zoom: number;
  panX: number;
  panY: number;
}

export interface EditorState {
  canvas: CanvasState;
  tool: 'select' | 'rectangle' | 'ellipse' | 'text' | 'line' | 'move';
  isDrawing: boolean;
  drawStartX: number;
  drawStartY: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
