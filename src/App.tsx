import { CanvasView } from './components/CanvasView';
import { LayerPanel } from './components/LayerPanel';
import { PropertyPanel } from './components/PropertyPanel';
import { useEditor } from './store/editorContext';

function Toolbar() {
  const { state, dispatch } = useEditor();

  const tools = [
    { id: 'select' as const, label: '选择', icon: '🖱', shortcut: 'V' },
    { id: 'rectangle' as const, label: '矩形', icon: '▢', shortcut: 'R' },
    { id: 'ellipse' as const, label: '椭圆', icon: '○', shortcut: 'E' },
    { id: 'line' as const, label: '线条', icon: '─', shortcut: 'L' },
    { id: 'move' as const, label: '手形', icon: '✋', shortcut: 'H' },
  ];

  return (
    <div className="h-12 bg-white border-b border-gray-200 flex items-center px-4 gap-1">
      <div className="flex items-center gap-1">
        <div className="flex items-center gap-2 mr-4">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">C</span>
          </div>
          <span className="font-semibold text-gray-800">CanvasCraft</span>
        </div>

        <div className="h-6 w-px bg-gray-300 mx-2" />

        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => dispatch({ type: 'SET_TOOL', payload: tool.id })}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all
              ${state.tool === tool.id
                ? 'bg-blue-500 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
              }
            `}
            title={`${tool.label} (${tool.shortcut})`}
          >
            <span>{tool.icon}</span>
            <span className="hidden md:inline">{tool.label}</span>
            <span className="text-xs opacity-60 hidden lg:inline">({tool.shortcut})</span>
          </button>
        ))}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500">
          {state.canvas.layers.length} 个图层
          {state.canvas.selectedLayerId ? ' · 已选中' : ''}
        </span>
      </div>
    </div>
  );
}

function App() {
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-gray-50">
      <Toolbar />

      <div className="flex-1 flex overflow-hidden">
        <div className="w-64 flex-shrink-0">
          <PropertyPanel />
        </div>

        <div className="flex-1 min-w-0">
          <CanvasView />
        </div>

        <div className="w-72 flex-shrink-0">
          <LayerPanel />
        </div>
      </div>
    </div>
  );
}

export default App;
