import { useState } from 'react';
import { useEditor } from '@/store/editorContext';
import { LayerItem } from './LayerItem';

export function LayerPanel() {
  const { state, dispatch } = useEditor();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const sortedLayers = [...state.canvas.layers].sort((a, b) => b.zIndex - a.zIndex);

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleDragOver = (index: number) => {
    setHoverIndex(index);
  };

  const handleDragEnd = () => {
    if (dragIndex !== null && hoverIndex !== null && dragIndex !== hoverIndex) {
      const newLayers = [...sortedLayers];
      const [removed] = newLayers.splice(dragIndex, 1);
      newLayers.splice(hoverIndex, 0, removed);
      
      const reorderedLayers = [...newLayers].reverse();
      dispatch({ type: 'REORDER_LAYERS', payload: reorderedLayers });
    }
    setDragIndex(null);
    setHoverIndex(null);
  };

  const handleAddRectangle = () => {
    dispatch({
      type: 'SET_TOOL',
      payload: 'rectangle',
    });
  };

  const handleAddEllipse = () => {
    dispatch({
      type: 'SET_TOOL',
      payload: 'ellipse',
    });
  };

  const handleAddText = () => {
    dispatch({
      type: 'SET_TOOL',
      payload: 'text',
    });
  };

  const handleAddLine = () => {
    dispatch({
      type: 'SET_TOOL',
      payload: 'line',
    });
  };

  return (
    <div className="flex flex-col h-full bg-white border-l border-gray-200">
      <div className="p-3 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-700">图层</h3>
          <span className="text-xs text-gray-500">{sortedLayers.length} 个图层</span>
        </div>
        
        <div className="flex gap-1 flex-wrap">
          <button
            onClick={handleAddRectangle}
            className={`px-3 py-1.5 text-xs rounded transition-colors ${
              state.tool === 'rectangle'
                ? 'bg-blue-500 text-white'
                : 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-700'
            }`}
            title="添加矩形"
          >
            ▢ 矩形
          </button>
          <button
            onClick={handleAddEllipse}
            className={`px-3 py-1.5 text-xs rounded transition-colors ${
              state.tool === 'ellipse'
                ? 'bg-blue-500 text-white'
                : 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-700'
            }`}
            title="添加椭圆"
          >
            ○ 椭圆
          </button>
          <button
            onClick={handleAddLine}
            className={`px-3 py-1.5 text-xs rounded transition-colors ${
              state.tool === 'line'
                ? 'bg-blue-500 text-white'
                : 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-700'
            }`}
            title="添加线条"
          >
            ─ 线条
          </button>
          <button
            onClick={handleAddText}
            className={`px-3 py-1.5 text-xs rounded transition-colors ${
              state.tool === 'text'
                ? 'bg-blue-500 text-white'
                : 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-700'
            }`}
            title="添加文字"
          >
            T 文字
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sortedLayers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4">
            <div className="text-4xl mb-2">📋</div>
            <p className="text-sm text-center">暂无图层</p>
            <p className="text-xs text-center mt-1">选择工具后在画布上绘制</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sortedLayers.map((layer, index) => (
              <LayerItem
                key={layer.id}
                layer={layer}
                isSelected={layer.id === state.canvas.selectedLayerId}
                index={index}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              />
            ))}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-gray-200 bg-gray-50">
        <div className="flex gap-1">
          <button
            onClick={() => {
              if (state.canvas.selectedLayerId) {
                dispatch({ type: 'MOVE_LAYER_UP', payload: state.canvas.selectedLayerId });
              }
            }}
            disabled={!state.canvas.selectedLayerId}
            className="flex-1 px-2 py-1.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ↑ 上移
          </button>
          <button
            onClick={() => {
              if (state.canvas.selectedLayerId) {
                dispatch({ type: 'MOVE_LAYER_DOWN', payload: state.canvas.selectedLayerId });
              }
            }}
            disabled={!state.canvas.selectedLayerId}
            className="flex-1 px-2 py-1.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ↓ 下移
          </button>
        </div>
      </div>
    </div>
  );
}
