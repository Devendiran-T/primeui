import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';

export type DrawingToolType =
  | 'trend_line'
  | 'horizontal_line'
  | 'vertical_line'
  | 'ray'
  | 'rectangle'
  | 'fibonacci'
  | 'text'
  | 'brush';

export interface DrawingPoint {
  time: number; // UNIX seconds
  price: number;
}

export interface DrawingStyle {
  color: string;
  lineWidth: number;
}

export interface ChartDrawingRecord {
  id: string;
  user_id: string;
  asset_id: string;
  timeframe: string;
  tool_type: DrawingToolType;
  points: DrawingPoint[];
  style: DrawingStyle;
  text: string | null;
  created_at: string;
  updated_at: string;
}

interface RawDrawingRow {
  id: string;
  user_id: string;
  asset_id: string;
  timeframe: string;
  tool_type: DrawingToolType;
  points_json: string;
  style_json: string;
  text: string | null;
  created_at: string;
  updated_at: string;
}

function hydrateRow(row: RawDrawingRow): ChartDrawingRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    asset_id: row.asset_id,
    timeframe: row.timeframe,
    tool_type: row.tool_type,
    points: JSON.parse(row.points_json) as DrawingPoint[],
    style: JSON.parse(row.style_json) as DrawingStyle,
    text: row.text,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class DrawingService {
  private db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  getDrawings(userId: string, assetId: string): ChartDrawingRecord[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM chart_drawings WHERE user_id = ? AND asset_id = ? ORDER BY created_at ASC'
      )
      .all(userId, assetId) as unknown as RawDrawingRow[];
    return rows.map(hydrateRow);
  }

  createDrawing(input: {
    id?: string;
    userId: string;
    assetId: string;
    timeframe: string;
    toolType: DrawingToolType;
    points: DrawingPoint[];
    style?: DrawingStyle;
    text?: string | null;
  }): ChartDrawingRecord {
    const id = input.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const style = input.style ?? { color: '#B44CFF', lineWidth: 2 };

    this.db
      .prepare(
        `INSERT INTO chart_drawings (
          id, user_id, asset_id, timeframe, tool_type, points_json, style_json, text, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.userId,
        input.assetId,
        input.timeframe,
        input.toolType,
        JSON.stringify(input.points),
        JSON.stringify(style),
        input.text ?? null,
        now,
        now
      );

    const created = this.db
      .prepare('SELECT * FROM chart_drawings WHERE id = ?')
      .get(id) as unknown as RawDrawingRow;
    return hydrateRow(created);
  }

  updateDrawing(
    id: string,
    userId: string,
    updates: { points?: DrawingPoint[]; style?: DrawingStyle; text?: string | null }
  ): ChartDrawingRecord | null {
    const existing = this.db
      .prepare('SELECT * FROM chart_drawings WHERE id = ? AND user_id = ?')
      .get(id, userId) as unknown as RawDrawingRow | undefined;
    if (!existing) return null;

    const now = new Date().toISOString();
    const pointsJson = updates.points ? JSON.stringify(updates.points) : existing.points_json;
    const styleJson = updates.style ? JSON.stringify(updates.style) : existing.style_json;
    const text = updates.text !== undefined ? updates.text : existing.text;

    this.db
      .prepare(
        `UPDATE chart_drawings
         SET points_json = ?, style_json = ?, text = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      )
      .run(pointsJson, styleJson, text, now, id, userId);

    const updated = this.db
      .prepare('SELECT * FROM chart_drawings WHERE id = ?')
      .get(id) as unknown as RawDrawingRow;
    return hydrateRow(updated);
  }

  deleteDrawing(id: string, userId: string): boolean {
    const result = this.db
      .prepare('DELETE FROM chart_drawings WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(result.changes) > 0;
  }

  clearDrawings(userId: string, assetId: string): number {
    const result = this.db
      .prepare('DELETE FROM chart_drawings WHERE user_id = ? AND asset_id = ?')
      .run(userId, assetId);
    return Number(result.changes);
  }
}
