import React, { createContext, useContext, useReducer, type ReactNode } from 'react';
import type { EditorState, Layer, LayerType } from '@/types';
import { createLayer, cloneLayer } from '@/utils/layerFactory';
import { normalizeRect } from '@/utils/geometry';

const initialState: EditorState = {
  canvas: {
    width: 800,
    height: 600,
    backgroundColor: '#ffffff',
    layers: [],
    selectedLayerId: null,
    zoom: 1,
    panX: 0,
    panY: 0,
  },
  tool: 'select',
  isDrawing: false,
  drawStartX: 0,
  drawStartY: 0,
};

type Action =
  | { type: 'SET_TOOL'; payload: EditorState['tool'] }
  | { type: 'SELECT_LAYER'; payload: string | null }
  | { type: 'ADD_LAYER'; payload: Layer }
  | { type: 'REMOVE_LAYER'; payload: string }
  | { type: 'UPDATE_LAYER'; payload: { id: string; updates: Partial<Layer> } }
  | { type: 'DUPLICATE_LAYER'; payload: string }
  | { type: 'MOVE_LAYER_UP'; payload: string }
  | { type: 'MOVE_LAYER_DOWN'; payload: string }
  | { type: 'TOGGLE_LAYER_VISIBILITY'; payload: string }
  | { type: 'TOGGLE_LAYER_LOCK'; payload: string }
  | { type: 'SET_CANVAS_SIZE'; payload: { width: number; height: number } }
  | { type: 'SET_CANVAS_BACKGROUND'; payload: string }
  | { type: 'SET_ZOOM'; payload: number }
  | { type: 'SET_PAN'; payload: { x: number; y: number } }
  | { type: 'START_DRAWING'; payload: { x: number; y: number } }
  | { type: 'UPDATE_DRAWING'; payload: { x: number; y: number } }
  | { type: 'END_DRAWING'; payload: { x: number; y: number } }
  | { type: 'REORDER_LAYERS'; payload: Layer[] }
  | { type: 'RESET_STATE' };

function editorReducer(state: EditorState, action: Action): EditorState {
  switch (action.type) {
    case 'SET_TOOL': {
      const isDrawingTool = ['rectangle', 'ellipse', 'line', 'text'].includes(action.payload);
      return {
        ...state,
        tool: action.payload,
        isDrawing: false,
        canvas: {
          ...state.canvas,
          selectedLayerId: isDrawingTool ? null : state.canvas.selectedLayerId,
        },
      };
    }

    case 'SELECT_LAYER':
      return {
        ...state,
        canvas: { ...state.canvas, selectedLayerId: action.payload },
      };

    case 'ADD_LAYER': {
      const newZIndex = state.canvas.layers.length;
      const newLayer = { ...action.payload, zIndex: newZIndex };
      return {
        ...state,
        canvas: {
          ...state.canvas,
          layers: [...state.canvas.layers, newLayer],
          selectedLayerId: newLayer.id,
        },
      };
    }

    case 'REMOVE_LAYER': {
      const newLayers = state.canvas.layers.filter((l) => l.id !== action.payload);
      const newLayersWithZIndex = newLayers.map((layer, index) => ({ ...layer, zIndex: index }));
      return {
        ...state,
        canvas: {
          ...state.canvas,
          layers: newLayersWithZIndex,
          selectedLayerId:
            state.canvas.selectedLayerId === action.payload ? null : state.canvas.selectedLayerId,
        },
      };
    }

    case 'UPDATE_LAYER':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          layers: state.canvas.layers.map((layer) =>
            layer.id === action.payload.id ? { ...layer, ...action.payload.updates } : layer
          ),
        },
      };

    case 'DUPLICATE_LAYER': {
      const sourceLayer = state.canvas.layers.find((l) => l.id === action.payload);
      if (!sourceLayer) return state;
      const newLayer = cloneLayer(sourceLayer);
      newLayer.zIndex = state.canvas.layers.length;
      return {
        ...state,
        canvas: {
          ...state.canvas,
          layers: [...state.canvas.layers, newLayer],
          selectedLayerId: newLayer.id,
        },
      };
    }

    case 'MOVE_LAYER_UP': {
      const layers = [...state.canvas.layers];
      const index = layers.findIndex((l) => l.id === action.payload);
      if (index < layers.length - 1) {
        [layers[index], layers[index + 1]] = [layers[index + 1], layers[index]];
        const newLayers = layers.map((layer, i) => ({ ...layer, zIndex: i }));
        return { ...state, canvas: { ...state.canvas, layers: newLayers } };
      }
      return state;
    }

    case 'MOVE_LAYER_DOWN': {
      const layers = [...state.canvas.layers];
      const index = layers.findIndex((l) => l.id === action.payload);
      if (index > 0) {
        [layers[index], layers[index - 1]] = [layers[index - 1], layers[index]];
        const newLayers = layers.map((layer, i) => ({ ...layer, zIndex: i }));
        return { ...state, canvas: { ...state.canvas, layers: newLayers } };
      }
      return state;
    }

    case 'TOGGLE_LAYER_VISIBILITY':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          layers: state.canvas.layers.map((layer) =>
            layer.id === action.payload ? { ...layer, visible: !layer.visible } : layer
          ),
        },
      };

    case 'TOGGLE_LAYER_LOCK':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          layers: state.canvas.layers.map((layer) =>
            layer.id === action.payload ? { ...layer, locked: !layer.locked } : layer
          ),
        },
      };

    case 'SET_CANVAS_SIZE':
      return {
        ...state,
        canvas: { ...state.canvas, width: action.payload.width, height: action.payload.height },
      };

    case 'SET_CANVAS_BACKGROUND':
      return {
        ...state,
        canvas: { ...state.canvas, backgroundColor: action.payload },
      };

    case 'SET_ZOOM':
      return {
        ...state,
        canvas: { ...state.canvas, zoom: Math.max(0.1, Math.min(10, action.payload)) },
      };

    case 'SET_PAN':
      return {
        ...state,
        canvas: { ...state.canvas, panX: action.payload.x, panY: action.payload.y },
      };

    case 'START_DRAWING':
      return {
        ...state,
        isDrawing: true,
        drawStartX: action.payload.x,
        drawStartY: action.payload.y,
      };

    case 'UPDATE_DRAWING':
      return state;

    case 'END_DRAWING': {
      if (!state.isDrawing) return state;

      const rect = normalizeRect(
        state.drawStartX,
        state.drawStartY,
        action.payload.x,
        action.payload.y
      );

      if (rect.width < 5 && rect.height < 5) {
        return { ...state, isDrawing: false };
      }

      const layerType = state.tool as LayerType;
      if (['rectangle', 'ellipse', 'line'].includes(layerType)) {
        const newLayer = createLayer(layerType, rect.x, rect.y, rect.width, rect.height);
        newLayer.zIndex = state.canvas.layers.length;

        return {
          ...state,
          isDrawing: false,
          canvas: {
            ...state.canvas,
            layers: [...state.canvas.layers, newLayer],
            selectedLayerId: newLayer.id,
          },
          tool: 'select',
        };
      }

      return { ...state, isDrawing: false };
    }

    case 'REORDER_LAYERS': {
      const newLayers = action.payload.map((layer, index) => ({ ...layer, zIndex: index }));
      return {
        ...state,
        canvas: { ...state.canvas, layers: newLayers },
      };
    }

    case 'RESET_STATE':
      return initialState;

    default:
      return state;
  }
}

interface EditorContextType {
  state: EditorState;
  dispatch: React.Dispatch<Action>;
  selectedLayer: Layer | null;
}

const EditorContext = createContext<EditorContextType | undefined>(undefined);

export function EditorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(editorReducer, initialState);

  const selectedLayer = state.canvas.layers.find((l) => l.id === state.canvas.selectedLayerId) || null;

  return (
    <EditorContext.Provider value={{ state, dispatch, selectedLayer }}>
      {children}
    </EditorContext.Provider>
  );
}

export function useEditor() {
  const context = useContext(EditorContext);
  if (context === undefined) {
    throw new Error('useEditor must be used within an EditorProvider');
  }
  return context;
}

export type { Action, EditorState };
