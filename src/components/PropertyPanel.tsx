import React, { useCallback, useState, useEffect } from 'react';
import { useEditor } from '@/store/editorContext';
import type { Layer } from '@/types';

const PRESET_COLORS = [
  '#000000', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#f3f4f6', '#ffffff',
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899',
  '#7c2b1b', '#9a3412', '#854d0e', '#166534', '#155e75', '#1e40af', '#5b21b6', '#9d174d',
];

interface NumberInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

function NumberInput({ label, value, onChange, min, max, step = 1, unit = '' }: NumberInputProps) {
  void step;
  const [inputValue, setInputValue] = useState(String(value));
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setInputValue(String(value));
    }
  }, [value, isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    const num = parseFloat(inputValue);
    if (!isNaN(num)) {
      let finalValue = num;
      if (min !== undefined) finalValue = Math.max(min, finalValue);
      if (max !== undefined) finalValue = Math.min(max, finalValue);
      if (finalValue !== value) {
        onChange(finalValue);
      }
    } else {
      setInputValue(String(value));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setInputValue(String(value));
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-gray-500">{label}</label>
      <div className="flex items-center gap-1">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            if (!isEditing) setIsEditing(true);
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
        />
        {unit && <span className="text-xs text-gray-400 w-6">{unit}</span>}
      </div>
    </div>
  );
}

interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowTransparent?: boolean;
}

function ColorPicker({ label, value, onChange, allowTransparent = false }: ColorPickerProps) {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="flex flex-col gap-1 relative">
      <label className="text-xs text-gray-500">{label}</label>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="w-8 h-8 rounded border border-gray-300 shadow-sm cursor-pointer"
          style={{ backgroundColor: value === 'transparent' ? 'transparent' : value }}
        >
          {value === 'transparent' && (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-6 h-0.5 bg-red-500 rotate-45" style={{ width: '150%' }} />
            </div>
          )}
        </button>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
        />
      </div>
      {showPicker && (
        <div className="absolute top-full left-0 mt-1 p-2 bg-white border border-gray-300 rounded-lg shadow-lg z-50">
          <div className="grid grid-cols-8 gap-1">
            {allowTransparent && (
              <button
                onClick={() => {
                  onChange('transparent');
                  setShowPicker(false);
                }}
                className={`w-5 h-5 rounded border cursor-pointer relative overflow-hidden ${
                  value === 'transparent' ? 'ring-2 ring-blue-500' : 'border-gray-300'
                }`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-gray-200 via-white to-gray-200" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-5 h-0.5 bg-red-500 rotate-45" style={{ width: '150%' }} />
                </div>
              </button>
            )}
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                onClick={() => {
                  onChange(color);
                  setShowPicker(false);
                }}
                className={`w-5 h-5 rounded border cursor-pointer ${
                  value === color ? 'ring-2 ring-blue-500' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface SliderInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
}

function SliderInput({ label, value, onChange, min, max, step = 1 }: SliderInputProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-center">
      <label className="text-xs text-gray-500">{label}</label>
      <span className="text-xs text-gray-600">{value}</span>
    </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
      />
    </div>
  );
}

interface SelectInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}

function SelectInput({ label, value, onChange, options }: SelectInputProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-gray-500">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function PropertyPanel() {
  const { selectedLayer, dispatch } = useEditor();

  const updateLayer = useCallback(
    (updates: Partial<Layer>) => {
      if (!selectedLayer) return;
      dispatch({
        type: 'UPDATE_LAYER',
        payload: { id: selectedLayer.id, updates },
      });
    },
    [selectedLayer, dispatch]
  );

  if (!selectedLayer) {
    return (
      <div className="flex flex-col h-full bg-white border-r border-gray-200">
        <div className="p-3 border-b border-gray-200 bg-gray-50">
          <h3 className="text-sm font-semibold text-gray-700">属性</h3>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-4 text-gray-400">
          <div className="text-4xl mb-2">🎨</div>
          <p className="text-sm text-center">选择一个图层</p>
          <p className="text-xs text-center mt-1">或在画布上绘制新图形</p>
        </div>
      </div>
    );
  }

  const layerTypeNames: Record<Layer['type'], string> = {
    rectangle: '矩形',
    ellipse: '椭圆',
    text: '文字',
    image: '图片',
    line: '线条',
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 overflow-y-auto">
      <div className="p-3 border-b border-gray-200 bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-700">属性</h3>
        <p className="text-xs text-gray-500 mt-1">
          {layerTypeNames[selectedLayer.type]} · {selectedLayer.name}
        </p>
      </div>

      <div className="p-3 space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-600 uppercase tracking-wider">位置和尺寸</p>
          <div className="grid grid-cols-2 gap-2">
            <NumberInput
              label="X 位置"
              value={Math.round(selectedLayer.x)}
              onChange={(v) => updateLayer({ x: v })}
            />
            <NumberInput
              label="Y 位置"
              value={Math.round(selectedLayer.y)}
              onChange={(v) => updateLayer({ y: v })}
            />
            <NumberInput
              label="宽度"
              value={Math.round(selectedLayer.width)}
              onChange={(v) => updateLayer({ width: v })}
              min={1}
            />
            <NumberInput
              label="高度"
              value={Math.round(selectedLayer.height)}
              onChange={(v) => updateLayer({ height: v })}
              min={1}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-600 uppercase tracking-wider">变换</p>
          <SliderInput
            label="旋转角度"
            value={selectedLayer.rotation}
            onChange={(v) => updateLayer({ rotation: v })}
            min={-180}
            max={180}
            step={1}
          />
          <SliderInput
            label="不透明度"
            value={Math.round(selectedLayer.opacity * 100)}
            onChange={(v) => updateLayer({ opacity: v / 100 })}
            min={0}
            max={100}
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-600 uppercase tracking-wider">外观</p>
          <div className="grid grid-cols-2 gap-2">
            {selectedLayer.type !== 'line' ? (
              <ColorPicker
                label="填充颜色"
                value={selectedLayer.fill}
                onChange={(v) => updateLayer({ fill: v })}
                allowTransparent
              />
            ) : null}
            <ColorPicker
              label="描边颜色"
              value={selectedLayer.stroke}
              onChange={(v) => updateLayer({ stroke: v })}
            />
          </div>
          <NumberInput
            label="描边宽度"
            value={selectedLayer.strokeWidth}
            onChange={(v) => updateLayer({ strokeWidth: v })}
            min={0}
            max={100}
          />
          {selectedLayer.type === 'rectangle' && (
            <NumberInput
              label="圆角"
              value={selectedLayer.borderRadius}
              onChange={(v) => updateLayer({ borderRadius: v })}
              min={0}
              max={Math.min(selectedLayer.width, selectedLayer.height) / 2}
            />
          )}
        </div>

        {selectedLayer.type === 'text' && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-600 uppercase tracking-wider">文字</p>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">文字内容</label>
              <textarea
                value={selectedLayer.textContent || ''}
                onChange={(e) => updateLayer({ textContent: e.target.value })}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 resize-none"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <NumberInput
                label="字号"
                value={selectedLayer.fontSize || 24}
                onChange={(v) => updateLayer({ fontSize: v })}
                min={8}
                max={200}
              />
              <SelectInput
                label="字重"
                value={selectedLayer.fontWeight || 'normal'}
                onChange={(v) => updateLayer({ fontWeight: v })}
                options={[
                  { value: 'normal', label: '正常' },
                  { value: 'bold', label: '粗体' },
                ]}
              />
            </div>
            <SelectInput
              label="对齐方式"
              value={selectedLayer.textAlign || 'left'}
              onChange={(v) => updateLayer({ textAlign: v as 'left' | 'center' | 'right' })}
              options={[
                { value: 'left', label: '左对齐' },
                { value: 'center', label: '居中' },
                { value: 'right', label: '右对齐' },
              ]}
            />
          </div>
        )}
      </div>

      <div className="p-3 border-t border-gray-200 bg-gray-50 mt-auto">
        <button
          onClick={() => dispatch({ type: 'REMOVE_LAYER', payload: selectedLayer.id })}
          className="w-full px-3 py-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors"
        >
          🗑 删除图层
        </button>
      </div>
    </div>
  );
}
