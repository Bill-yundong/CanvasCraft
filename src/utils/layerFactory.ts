import { v4 as uuidv4 } from 'uuid';
import type { Layer, LayerType } from '@/types';

export const createLayer = (type: LayerType, x: number, y: number, width: number, height: number): Layer => {
  const id = uuidv4();
  const baseLayer: Layer = {
    id,
    type,
    name: getDefaultLayerName(type),
    x,
    y,
    width,
    height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    zIndex: 0,
    fill: getDefaultFill(type),
    stroke: '#333333',
    strokeWidth: 0,
    borderRadius: 0,
  };

  switch (type) {
    case 'text':
      return {
        ...baseLayer,
        textContent: '双击编辑文字',
        fontSize: 24,
        fontFamily: 'system-ui',
        fontWeight: 'normal',
        textAlign: 'left',
      };
    case 'image':
      return {
        ...baseLayer,
        imageUrl: '',
      };
    default:
      return baseLayer;
  }
};

export const getDefaultLayerName = (type: LayerType): string => {
  const names: Record<LayerType, string> = {
    rectangle: '矩形',
    ellipse: '椭圆',
    text: '文字',
    image: '图片',
    line: '线条',
  };
  return names[type];
};

export const getDefaultFill = (type: LayerType): string => {
  switch (type) {
    case 'rectangle':
      return '#3b82f6';
    case 'ellipse':
      return '#10b981';
    case 'text':
      return '#1f2937';
    case 'line':
      return '#ef4444';
    default:
      return '#6b7280';
  }
};

export const cloneLayer = (layer: Layer): Layer => {
  return {
    ...layer,
    id: uuidv4(),
    name: `${layer.name} 副本`,
    x: layer.x + 20,
    y: layer.y + 20,
  };
};
