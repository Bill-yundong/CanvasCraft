import React, { useState, useRef, useEffect } from 'react';
import type { Layer } from '@/types';
import { useEditor } from '@/store/editorContext';

interface LayerItemProps {
  layer: Layer;
  isSelected: boolean;
  index: number;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDragEnd: () => void;
}

const layerTypeIcons: Record<Layer['type'], string> = {
  rectangle: '▢',
  ellipse: '○',
  text: 'T',
  image: '🖼',
  line: '─',
};

export function LayerItem({
  layer,
  isSelected,
  index,
  onDragStart,
  onDragOver,
  onDragEnd,
}: LayerItemProps) {
  const { dispatch } = useEditor();
  const [isDragging, setIsDragging] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(layer.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSelect = (e: React.MouseEvent) => {
    if (isEditing) return;
    e.stopPropagation();
    dispatch({ type: 'SELECT_LAYER', payload: layer.id });
  };

  const handleToggleVisibility = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: 'TOGGLE_LAYER_VISIBILITY', payload: layer.id });
  };

  const handleToggleLock = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: 'TOGGLE_LAYER_LOCK', payload: layer.id });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: 'REMOVE_LAYER', payload: layer.id });
  };

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: 'DUPLICATE_LAYER', payload: layer.id });
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!layer.locked) {
      setIsEditing(true);
      setEditName(layer.name);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditName(e.target.value);
  };

  const handleNameBlur = () => {
    setIsEditing(false);
    if (editName.trim() && editName.trim() !== layer.name) {
      dispatch({
        type: 'UPDATE_LAYER',
        payload: { id: layer.id, updates: { name: editName.trim() } },
      });
    }
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNameBlur();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    if (layer.locked) {
      e.preventDefault();
      return;
    }
    setIsDragging(true);
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragging) {
      setIsDragOver(true);
      onDragOver(index);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setIsDragOver(false);
    onDragEnd();
  };

  return (
    <div
      draggable={!layer.locked}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDragEnd={handleDragEnd}
      onClick={handleSelect}
      onDoubleClick={handleDoubleClick}
      className={`
        flex items-center gap-2 px-3 py-2 cursor-pointer border-l-4 transition-all
        ${isSelected ? 'bg-blue-50 border-l-blue-500' : 'border-l-transparent hover:bg-gray-50'}
        ${isDragging ? 'opacity-50' : ''}
        ${isDragOver ? 'border-t-2 border-t-blue-500' : ''}
        ${layer.locked ? 'opacity-60' : ''}
      `}
    >
      <div
        className={`
          w-8 h-8 flex items-center justify-center rounded text-sm font-medium
          ${isSelected ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}
        `}
      >
        {layerTypeIcons[layer.type]}
      </div>

      <div className="flex-1 min-w-0">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={editName}
            onChange={handleNameChange}
            onBlur={handleNameBlur}
            onKeyDown={handleNameKeyDown}
            className="w-full text-sm bg-white border border-blue-300 rounded px-1 py-0.5 outline-none"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div className="text-sm truncate" style={{ color: layer.visible ? 'inherit' : '#9ca3af' }}>
            {layer.name}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={handleToggleVisibility}
          className={`p-1.5 rounded hover:bg-gray-200 transition-colors ${
            layer.visible ? 'text-gray-600' : 'text-gray-300'
          }`}
          title={layer.visible ? '隐藏' : '显示'}
        >
          {layer.visible ? '👁' : '👁‍🗨'}
        </button>

        <button
          onClick={handleToggleLock}
          className={`p-1.5 rounded hover:bg-gray-200 transition-colors ${
            layer.locked ? 'text-amber-500' : 'text-gray-400'
          }`}
          title={layer.locked ? '解锁' : '锁定'}
        >
          {layer.locked ? '🔒' : '🔓'}
        </button>

        {isSelected && (
          <>
            <button
              onClick={handleDuplicate}
              className="p-1.5 rounded hover:bg-gray-200 text-gray-500 transition-colors"
              title="复制图层"
            >
              📋
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 rounded hover:bg-red-100 text-red-500 transition-colors"
              title="删除图层"
            >
              🗑
            </button>
          </>
        )}
      </div>
    </div>
  );
}
