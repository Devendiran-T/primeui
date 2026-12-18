import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eraser,
  GitCommitHorizontal,
  Layers,
  Minus,
  MousePointer,
  MoveUpRight,
  Pencil,
  Redo2,
  SeparatorVertical,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import type { ActiveDrawingTool } from '../../types/market';

interface DrawingToolbarProps {
  activeTool: ActiveDrawingTool;
  onSelectTool: (tool: ActiveDrawingTool) => void;
  selectedDrawingId: string | null;
  onRemoveSelected: () => void;
  onClearAll: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  drawingCount: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const TOOLS: Array<{
  id: ActiveDrawingTool;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: 'Cursor', Icon: MousePointer },
  { id: 'crosshair', label: 'Crosshair', Icon: Crosshair },
  { id: 'trend_line', label: 'Trend Line', Icon: GitCommitHorizontal },
  { id: 'horizontal_line', label: 'Horizontal Line', Icon: Minus },
  { id: 'vertical_line', label: 'Vertical Line', Icon: SeparatorVertical },
  { id: 'ray', label: 'Ray', Icon: MoveUpRight },
  { id: 'rectangle', label: 'Rectangle', Icon: Square },
  { id: 'fibonacci', label: 'Fibonacci Retracement', Icon: Layers },
  { id: 'text', label: 'Text Annotation', Icon: Type },
  { id: 'brush', label: 'Brush', Icon: Pencil },
];

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  activeTool,
  onSelectTool,
  selectedDrawingId,
  onRemoveSelected,
  onClearAll,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  drawingCount,
  collapsed,
  onToggleCollapse,
}) => {
  return (
    <aside
      aria-label="Drawing Toolbar"
      className={`flex shrink-0 flex-col items-center justify-between border-r border-[#9B46FF]/25 bg-[#090414]/95 py-2 transition-all duration-200 ${
        collapsed ? 'w-9' : 'w-11'
      }`}
    >
      <div className="flex w-full flex-col items-center gap-1 px-1">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand drawing toolbar' : 'Collapse drawing toolbar'}
          title={collapsed ? 'Expand Drawing Tools' : 'Collapse Drawing Tools'}
          className="mb-1 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#C9B8E8] transition-colors hover:border-[#9B46FF]/55 hover:text-white"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5 text-[#B44CFF]" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5 text-[#B44CFF]" />
          )}
        </button>

        {!collapsed && (
          <>
            {TOOLS.map(({ id, label, Icon }) => {
              const active = activeTool === id;
              return (
                <button
                  key={String(id)}
                  type="button"
                  onClick={() => onSelectTool(active ? null : id)}
                  title={label}
                  aria-label={label}
                  aria-pressed={active}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-all duration-150 ${
                    active
                      ? 'border-[#B44CFF] bg-[#8B20FF]/35 text-white shadow-[0_0_12px_rgba(139,32,255,0.5)]'
                      : 'border-transparent text-[#C9B8E8] hover:border-[#9B46FF]/40 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}

            <div className="my-1 h-px w-6 bg-white/10" />

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#C9B8E8] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#C9B8E8] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onRemoveSelected}
              disabled={!selectedDrawingId}
              aria-label="Delete Selected"
              title="Delete Selected"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-300 transition-colors hover:bg-rose-500/15 disabled:opacity-30"
            >
              <Eraser className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onClearAll}
              disabled={drawingCount === 0}
              aria-label="Clear Drawings"
              title="Clear Drawings"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-300 transition-colors hover:bg-rose-500/15 disabled:opacity-30"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>

      {!collapsed && drawingCount > 0 && (
        <span
          title={`${drawingCount} saved drawings`}
          className="rounded-full bg-[#8B20FF]/30 px-1.5 py-0.5 text-[9px] font-bold text-white"
        >
          {drawingCount}
        </span>
      )}
    </aside>
  );
};
