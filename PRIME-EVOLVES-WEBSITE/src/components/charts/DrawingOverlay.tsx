import React, { useRef, useState } from 'react';
import type {
  ActiveDrawingTool,
  ChartDrawing,
  DrawingPoint,
  DrawingToolType,
} from '../../types/market';

export interface CoordConverter {
  toPixel: (pt: DrawingPoint) => { x: number; y: number } | null;
  toChartPoint: (x: number, y: number) => DrawingPoint | null;
  width: number;
  height: number;
}

interface DrawingOverlayProps {
  drawings: ChartDrawing[];
  activeTool: ActiveDrawingTool;
  selectedDrawingId: string | null;
  onSelectDrawing: (id: string | null) => void;
  onCreateDrawing: (
    toolType: DrawingToolType,
    points: DrawingPoint[],
    text?: string | null
  ) => void;
  onUpdateDrawing: (id: string, points: DrawingPoint[]) => void;
  coordConverter: CoordConverter;
}

const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

export const DrawingOverlay: React.FC<DrawingOverlayProps> = ({
  drawings,
  activeTool,
  selectedDrawingId,
  onSelectDrawing,
  onCreateDrawing,
  onUpdateDrawing,
  coordConverter,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draftPoints, setDraftPoints] = useState<DrawingPoint[] | null>(null);
  const [draggingState, setDraggingState] = useState<{
    drawingId: string;
    startChartPoint: DrawingPoint;
    originalPoints: DrawingPoint[];
  } | null>(null);

  const isDrawingMode =
    activeTool !== null && activeTool !== 'select' && activeTool !== 'crosshair';

  const getLocalCoords = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getLocalCoords(e);
    if (!coords) return;
    const chartPt = coordConverter.toChartPoint(coords.x, coords.y);
    if (!chartPt) return;

    if (!isDrawingMode) return;

    if (activeTool === 'horizontal_line' || activeTool === 'vertical_line') {
      onCreateDrawing(activeTool, [chartPt]);
      return;
    }

    if (activeTool === 'text') {
      const label = window.prompt('Enter chart annotation text:', 'Key Level') || 'Annotation';
      onCreateDrawing('text', [chartPt], label);
      return;
    }

    if (activeTool === 'brush') {
      setDraftPoints([chartPt]);
      return;
    }

    // Two-point tools: trend_line, ray, rectangle, fibonacci
    setDraftPoints([chartPt, chartPt]);
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getLocalCoords(e);
    if (!coords) return;
    const chartPt = coordConverter.toChartPoint(coords.x, coords.y);
    if (!chartPt) return;

    if (draggingState) {
      const dt = chartPt.time - draggingState.startChartPoint.time;
      const dp = chartPt.price - draggingState.startChartPoint.price;
      const moved = draggingState.originalPoints.map((p) => ({
        time: p.time + dt,
        price: p.price + dp,
      }));
      onUpdateDrawing(draggingState.drawingId, moved);
      return;
    }

    if (!draftPoints || !isDrawingMode) return;

    if (activeTool === 'brush') {
      setDraftPoints((prev) => (prev ? [...prev, chartPt] : [chartPt]));
    } else if (draftPoints.length >= 1) {
      setDraftPoints([draftPoints[0], chartPt]);
    }
  };

  const handleMouseUp = () => {
    if (draggingState) {
      setDraggingState(null);
      return;
    }

    if (!draftPoints || !isDrawingMode) return;
    if (activeTool === 'brush') {
      if (draftPoints.length >= 2) {
        onCreateDrawing('brush', draftPoints);
      }
    } else if (
      activeTool === 'trend_line' ||
      activeTool === 'ray' ||
      activeTool === 'rectangle' ||
      activeTool === 'fibonacci'
    ) {
      if (draftPoints.length === 2) {
        onCreateDrawing(activeTool, draftPoints);
      }
    }
    setDraftPoints(null);
  };

  const renderShape = (
    id: string,
    toolType: DrawingToolType,
    points: DrawingPoint[],
    color: string,
    lineWidth: number,
    text?: string | null,
    isSelected = false,
    isDraft = false
  ) => {
    const pixels = points
      .map((p) => coordConverter.toPixel(p))
      .filter((p): p is { x: number; y: number } => p !== null);

    if (pixels.length === 0) return null;

    const stroke = isSelected ? '#FDE047' : color;
    const interactiveProps = isDraft
      ? {}
      : {
          className: 'cursor-pointer pointer-events-auto',
          onMouseDown: (e: React.MouseEvent) => {
            if (isDrawingMode) return;
            e.stopPropagation();
            onSelectDrawing(id);
            const rect = svgRef.current?.getBoundingClientRect();
            if (!rect) return;
            const pt = coordConverter.toChartPoint(
              e.clientX - rect.left,
              e.clientY - rect.top
            );
            if (pt) {
              setDraggingState({
                drawingId: id,
                startChartPoint: pt,
                originalPoints: points,
              });
            }
          },
        };

    if (toolType === 'horizontal_line') {
      const y = pixels[0].y;
      return (
        <g key={id} {...interactiveProps}>
          <line x1={0} y1={y} x2={coordConverter.width} y2={y} stroke="transparent" strokeWidth={10} />
          <line x1={0} y1={y} x2={coordConverter.width} y2={y} stroke={stroke} strokeWidth={lineWidth} strokeDasharray="5 3" />
          <text x={8} y={y - 5} fill={stroke} fontSize={10} fontWeight="bold">
            {points[0].price.toFixed(2)}
          </text>
        </g>
      );
    }

    if (toolType === 'vertical_line') {
      const x = pixels[0].x;
      return (
        <g key={id} {...interactiveProps}>
          <line x1={x} y1={0} x2={x} y2={coordConverter.height} stroke="transparent" strokeWidth={10} />
          <line x1={x} y1={0} x2={x} y2={coordConverter.height} stroke={stroke} strokeWidth={lineWidth} strokeDasharray="5 3" />
        </g>
      );
    }

    if (toolType === 'text') {
      const { x, y } = pixels[0];
      return (
        <g key={id} {...interactiveProps}>
          <rect
            x={x - 4}
            y={y - 16}
            width={(text?.length ?? 8) * 7 + 12}
            height={20}
            rx={4}
            fill="rgba(16,8,36,0.85)"
            stroke={stroke}
            strokeWidth={1}
          />
          <text x={x + 2} y={y - 2} fill="#FFFFFF" fontSize={11} fontWeight="600">
            {text || 'Annotation'}
          </text>
        </g>
      );
    }

    if (toolType === 'brush') {
      const d = pixels.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      return (
        <g key={id} {...interactiveProps}>
          <path d={d} fill="none" stroke="transparent" strokeWidth={10} />
          <path d={d} fill="none" stroke={stroke} strokeWidth={lineWidth} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    }

    if (pixels.length < 2) return null;
    const [p1, p2] = pixels;

    if (toolType === 'trend_line') {
      return (
        <g key={id} {...interactiveProps}>
          <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="transparent" strokeWidth={10} />
          <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={stroke} strokeWidth={lineWidth} />
          <circle cx={p1.x} cy={p1.y} r={3.5} fill={stroke} />
          <circle cx={p2.x} cy={p2.y} r={3.5} fill={stroke} />
        </g>
      );
    }

    if (toolType === 'ray') {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const scale = Math.hypot(dx, dy) > 1 ? 2000 / Math.hypot(dx, dy) : 1;
      const ex = p1.x + dx * scale;
      const ey = p1.y + dy * scale;
      return (
        <g key={id} {...interactiveProps}>
          <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke="transparent" strokeWidth={10} />
          <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke={stroke} strokeWidth={lineWidth} />
          <circle cx={p1.x} cy={p1.y} r={3.5} fill={stroke} />
        </g>
      );
    }

    if (toolType === 'rectangle') {
      const x = Math.min(p1.x, p2.x);
      const y = Math.min(p1.y, p2.y);
      const w = Math.abs(p2.x - p1.x);
      const h = Math.abs(p2.y - p1.y);
      return (
        <g key={id} {...interactiveProps}>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill="rgba(139, 32, 255, 0.14)"
            stroke={stroke}
            strokeWidth={lineWidth}
          />
        </g>
      );
    }

    if (toolType === 'fibonacci') {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x, minX + 120);
      const highPrice = points[0].price;
      const lowPrice = points[1].price;
      return (
        <g key={id} {...interactiveProps}>
          {FIB_LEVELS.map((lvl) => {
            const y = p1.y + (p2.y - p1.y) * lvl;
            const lvlPrice = highPrice + (lowPrice - highPrice) * lvl;
            return (
              <g key={lvl}>
                <line
                  x1={minX}
                  y1={y}
                  x2={maxX}
                  y2={y}
                  stroke={stroke}
                  strokeWidth={1}
                  strokeOpacity={0.85}
                />
                <text x={minX + 4} y={y - 3} fill="#E6DCF8" fontSize={10}>
                  {(lvl * 100).toFixed(1)}% ({lvlPrice.toFixed(2)})
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    return null;
  };

  return (
    <svg
      ref={svgRef}
      width={coordConverter.width}
      height={coordConverter.height}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      className={`absolute inset-0 z-20 ${
        isDrawingMode || draggingState
          ? 'pointer-events-auto cursor-crosshair'
          : 'pointer-events-none'
      }`}
    >
      {drawings.map((d) =>
        renderShape(
          d.id,
          d.tool_type,
          d.points,
          d.style.color,
          d.style.lineWidth,
          d.text,
          d.id === selectedDrawingId
        )
      )}

      {draftPoints &&
        isDrawingMode &&
        renderShape(
          '__draft__',
          activeTool as DrawingToolType,
          draftPoints,
          '#D79EFF',
          2,
          null,
          false,
          true
        )}
    </svg>
  );
};
