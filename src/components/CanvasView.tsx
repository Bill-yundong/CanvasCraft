import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useEditor } from '@/store/editorContext';
import { CanvasRenderer } from '@/canvas/renderer';
import { getLayerAtPoint, screenToCanvas, normalizeRect } from '@/utils/geometry';
import type { Layer } from '@/types';

type InteractionMode =
  | 'idle'
  | 'drawing'
  | 'dragging-layer'
  | 'resizing'
  | 'panning';

type ResizeHandle =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | null;

export function CanvasView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const animationFrameRef = useRef<number>(0);

  const { state, dispatch, selectedLayer } = useEditor();
  const { canvas, tool } = state;

  const [interactionMode, setInteractionMode] = useState<InteractionMode>('idle');
  const [resizeHandle, setResizeHandle] = useState<ResizeHandle>(null);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [dragStartLayerPos, setDragStartLayerPos] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [panStartPos, setPanStartPos] = useState({ x: 0, y: 0 });
  const [previewRect, setPreviewRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [drawStartPoint, setDrawStartPoint] = useState({ x: 0, y: 0 });

  const getCanvasPoint = useCallback(
    (clientX: number, clientY: number) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      const screenX = clientX - rect.left;
      const screenY = clientY - rect.top;
      return screenToCanvas(
        screenX,
        screenY,
        canvas.width,
        canvas.height,
        canvas.zoom,
        canvas.panX,
        canvas.panY
      );
    },
    [canvas]
  );

  const getResizeHandleAtPoint = useCallback(
    (point: { x: number; y: number }, layer: Layer): ResizeHandle => {
      const { x, y, width, height } = layer;
      const handleSize = 8 / canvas.zoom;

      const handles: { pos: ResizeHandle; x: number; y: number }[] = [
        { pos: 'top-left', x: x, y: y },
        { pos: 'top-center', x: x + width / 2, y: y },
        { pos: 'top-right', x: x + width, y: y },
        { pos: 'middle-left', x: x, y: y + height / 2 },
        { pos: 'middle-right', x: x + width, y: y + height / 2 },
        { pos: 'bottom-left', x: x, y: y + height },
        { pos: 'bottom-center', x: x + width / 2, y: y + height },
        { pos: 'bottom-right', x: x + width, y: y + height },
      ];

      for (const handle of handles) {
        if (
          Math.abs(point.x - handle.x) <= handleSize &&
          Math.abs(point.y - handle.y) <= handleSize
        ) {
          return handle.pos;
        }
      }
      return null;
    },
    [canvas.zoom]
  );

  const getCursor = useCallback((): string => {
    if (interactionMode === 'panning') return 'grabbing';
    if (tool === 'move') return 'grab';
    if (tool === 'select' && resizeHandle) {
      switch (resizeHandle) {
        case 'top-left':
        case 'bottom-right':
          return 'nwse-resize';
        case 'top-right':
        case 'bottom-left':
          return 'nesw-resize';
        case 'top-center':
        case 'bottom-center':
          return 'ns-resize';
        case 'middle-left':
        case 'middle-right':
          return 'ew-resize';
        default:
          return 'default';
      }
    }
    if (tool === 'select' && interactionMode === 'dragging-layer') return 'move';
    if (tool === 'select') return 'default';
    if (['rectangle', 'ellipse', 'line'].includes(tool)) return 'crosshair';
    return 'default';
  }, [interactionMode, tool, resizeHandle]);

  const render = useCallback(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !rendererRef.current) return;

    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    const renderer = rendererRef.current;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);

    renderer.setTransform(canvas.zoom, canvas.panX, canvas.panY, centerX, centerY);
    renderer.clear(canvas.width, canvas.height, canvas.backgroundColor);
    renderer.drawGrid(canvas.width, canvas.height, 20);
    renderer.drawLayers(canvas.layers, canvas.selectedLayerId, canvas.zoom);

    if (previewRect && (tool === 'rectangle' || tool === 'ellipse' || tool === 'line')) {
      ctx.save();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2 / canvas.zoom;
      ctx.setLineDash([6 / canvas.zoom, 4 / canvas.zoom]);

      if (tool === 'line') {
        ctx.beginPath();
        ctx.moveTo(drawStartPoint.x, drawStartPoint.y);
        ctx.lineTo(previewRect.x + previewRect.width, previewRect.y + previewRect.height);
        ctx.stroke();
      } else {
        ctx.strokeRect(previewRect.x, previewRect.y, previewRect.width, previewRect.height);
      }

      ctx.restore();
    }
  }, [canvas, previewRect, tool, drawStartPoint]);

  useEffect(() => {
    const animate = () => {
      render();
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animationFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [render]);

  useEffect(() => {
    setInteractionMode('idle');
    setResizeHandle(null);
    setPreviewRect(null);
  }, [tool]);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    const containerEl = containerRef.current;
    if (!canvasEl || !containerEl) return;

    const resizeCanvas = () => {
      const rect = containerEl.getBoundingClientRect();
      canvasEl.width = rect.width;
      canvasEl.height = rect.height;

      const ctx = canvasEl.getContext('2d');
      if (ctx) {
        rendererRef.current = new CanvasRenderer(ctx);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const point = getCanvasPoint(e.clientX, e.clientY);

      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        setInteractionMode('panning');
        setPanStartPos({ x: e.clientX - canvas.panX, y: e.clientY - canvas.panY });
        return;
      }

      if (tool === 'move') {
        setInteractionMode('panning');
        setPanStartPos({ x: e.clientX - canvas.panX, y: e.clientY - canvas.panY });
        return;
      }

      if (['rectangle', 'ellipse', 'line'].includes(tool)) {
        dispatch({ type: 'START_DRAWING', payload: point });
        setInteractionMode('drawing');
        setDrawStartPoint(point);
        setPreviewRect({ x: point.x, y: point.y, width: 0, height: 0 });
        return;
      }

      if (tool === 'select') {
        const clickedLayer = getLayerAtPoint(canvas.layers, point);

        if (selectedLayer) {
          const handle = getResizeHandleAtPoint(point, selectedLayer);
          if (handle) {
            setResizeHandle(handle);
            setInteractionMode('resizing');
            setDragStartPos(point);
            setDragStartLayerPos({
              x: selectedLayer.x,
              y: selectedLayer.y,
              width: selectedLayer.width,
              height: selectedLayer.height,
            });
            return;
          }
        }

        if (clickedLayer) {
          if (canvas.selectedLayerId !== clickedLayer.id) {
            dispatch({ type: 'SELECT_LAYER', payload: clickedLayer.id });
          }
          setInteractionMode('dragging-layer');
          setDragStartPos(point);
          setDragStartLayerPos({
            x: clickedLayer.x,
            y: clickedLayer.y,
            width: clickedLayer.width,
            height: clickedLayer.height,
          });
        } else {
          dispatch({ type: 'SELECT_LAYER', payload: null });
        }
        return;
      }
    },
    [
      getCanvasPoint,
      tool,
      selectedLayer,
      canvas,
      dispatch,
      getResizeHandleAtPoint,
    ]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const point = getCanvasPoint(e.clientX, e.clientY);

      if (interactionMode === 'panning') {
        const newPanX = e.clientX - panStartPos.x;
        const newPanY = e.clientY - panStartPos.y;
        dispatch({ type: 'SET_PAN', payload: { x: newPanX, y: newPanY } });
        return;
      }

      if (interactionMode === 'dragging-layer' && selectedLayer) {
        const dx = point.x - dragStartPos.x;
        const dy = point.y - dragStartPos.y;
        dispatch({
          type: 'UPDATE_LAYER',
          payload: {
            id: selectedLayer.id,
            updates: {
              x: dragStartLayerPos.x + dx,
              y: dragStartLayerPos.y + dy,
            },
          },
        });
        return;
      }

      if (interactionMode === 'resizing' && selectedLayer && resizeHandle) {
        const dx = point.x - dragStartPos.x;
        const dy = point.y - dragStartPos.y;
        const { x, y, width, height } = dragStartLayerPos;

        let newX = x;
        let newY = y;
        let newWidth = width;
        let newHeight = height;

        switch (resizeHandle) {
          case 'top-left':
            newX = x + dx;
            newY = y + dy;
            newWidth = width - dx;
            newHeight = height - dy;
            break;
          case 'top-center':
            newY = y + dy;
            newHeight = height - dy;
            break;
          case 'top-right':
            newY = y + dy;
            newWidth = width + dx;
            newHeight = height - dy;
            break;
          case 'middle-left':
            newX = x + dx;
            newWidth = width - dx;
            break;
          case 'middle-right':
            newWidth = width + dx;
            break;
          case 'bottom-left':
            newX = x + dx;
            newWidth = width - dx;
            newHeight = height + dy;
            break;
          case 'bottom-center':
            newHeight = height + dy;
            break;
          case 'bottom-right':
            newWidth = width + dx;
            newHeight = height + dy;
            break;
        }

        if (newWidth < 5) {
          newWidth = 5;
          if (resizeHandle.includes('left')) {
            newX = x + width - 5;
          }
        }
        if (newHeight < 5) {
          newHeight = 5;
          if (resizeHandle.includes('top')) {
            newY = y + height - 5;
          }
        }

        dispatch({
          type: 'UPDATE_LAYER',
          payload: {
            id: selectedLayer.id,
            updates: { x: newX, y: newY, width: newWidth, height: newHeight },
          },
        });
        return;
      }

      if (interactionMode === 'drawing') {
        const rect = normalizeRect(drawStartPoint.x, drawStartPoint.y, point.x, point.y);
        setPreviewRect(rect);
        return;
      }

      if (tool === 'select' && selectedLayer && interactionMode === 'idle') {
        const handle = getResizeHandleAtPoint(point, selectedLayer);
        setResizeHandle(handle);
      }
    },
    [
      getCanvasPoint,
      interactionMode,
      panStartPos,
      dispatch,
      selectedLayer,
      dragStartPos,
      dragStartLayerPos,
      resizeHandle,
      drawStartPoint,
      tool,
      getResizeHandleAtPoint,
    ]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent) => {
      const point = getCanvasPoint(e.clientX, e.clientY);

      if (interactionMode === 'drawing') {
        dispatch({ type: 'END_DRAWING', payload: point });
        setPreviewRect(null);
      }

      setInteractionMode('idle');
      setResizeHandle(null);
    },
    [getCanvasPoint, interactionMode, dispatch]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      const newZoom = Math.max(0.1, Math.min(10, canvas.zoom + delta));
      dispatch({ type: 'SET_ZOOM', payload: newZoom });
    },
    [canvas.zoom, dispatch]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (canvas.selectedLayerId) {
          dispatch({ type: 'REMOVE_LAYER', payload: canvas.selectedLayerId });
        }
      }
      if (e.key === 'Escape') {
        dispatch({ type: 'SELECT_LAYER', payload: null });
        setInteractionMode('idle');
        setPreviewRect(null);
      }
      if (e.key === 'v' || e.key === 'V') {
        dispatch({ type: 'SET_TOOL', payload: 'select' });
      }
      if (e.key === 'r' || e.key === 'R') {
        dispatch({ type: 'SET_TOOL', payload: 'rectangle' });
      }
      if (e.key === 'e' || e.key === 'E') {
        dispatch({ type: 'SET_TOOL', payload: 'ellipse' });
      }
      if (e.key === 'l' || e.key === 'L') {
        dispatch({ type: 'SET_TOOL', payload: 'line' });
      }
      if (e.key === 'h' || e.key === 'H') {
        dispatch({ type: 'SET_TOOL', payload: 'move' });
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'd') {
        e.preventDefault();
        if (canvas.selectedLayerId) {
          dispatch({ type: 'DUPLICATE_LAYER', payload: canvas.selectedLayerId });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch, canvas.selectedLayerId]);

  return (
    <div ref={containerRef} className="flex-1 relative overflow-hidden bg-gray-100">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="absolute inset-0"
        style={{ cursor: getCursor() }}
      />

      <div className="absolute top-4 left-4 flex items-center gap-2 bg-white/90 backdrop-blur px-3 py-2 rounded-lg shadow-lg border border-gray-200">
        <span className="text-xs text-gray-500">缩放:</span>
        <button
          onClick={() => dispatch({ type: 'SET_ZOOM', payload: Math.max(0.1, canvas.zoom - 0.1) })}
          className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded"
        >
          −
        </button>
        <span className="text-sm font-medium text-gray-700 w-12 text-center">
          {Math.round(canvas.zoom * 100)}%
        </span>
        <button
          onClick={() => dispatch({ type: 'SET_ZOOM', payload: Math.min(10, canvas.zoom + 0.1) })}
          className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded"
        >
          +
        </button>
        <div className="w-px h-4 bg-gray-300 mx-1" />
        <button
          onClick={() => {
            dispatch({ type: 'SET_ZOOM', payload: 1 });
            dispatch({ type: 'SET_PAN', payload: { x: 0, y: 0 } });
          }}
          className="text-xs text-gray-600 hover:text-gray-800"
        >
          重置视图
        </button>
      </div>

      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur px-3 py-2 rounded-lg shadow-lg border border-gray-200">
        <span className="text-xs text-gray-500">
          画布: {canvas.width} × {canvas.height}px | 缩放: {Math.round(canvas.zoom * 100)}%
        </span>
      </div>

      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-2 rounded-lg shadow-lg border border-gray-200">
        <div className="text-xs text-gray-500 mb-1">快捷键</div>
        <div className="text-xs text-gray-400 space-y-0.5">
          <div>V: 选择工具</div>
          <div>R: 矩形</div>
          <div>E: 椭圆</div>
          <div>L: 线条</div>
          <div>H: 手形</div>
          <div>Delete: 删除</div>
          <div>Ctrl+D: 复制</div>
        </div>
      </div>
    </div>
  );
}
