import type { LayoutedNode, LayoutedSubNode, LayoutedEdge, BranchEdge, Camera } from "@/lib/types";

// ═══ Style Constants ═══

const ROUTE_STYLES = {
  primary: { color: "#2ecc71", width: 2.5, dash: [] as number[], alpha: 1.0, glowBlur: 8 },
  alternative: { color: "#555555", width: 1.5, dash: [8, 4], alpha: 0.4, glowBlur: 0 },
};

const BRANCH_COLORS: Record<string, string> = {
  hotel: "#2ecc71",
  sight: "#3498db",
  transport: "#f39c12",
};

// ═══ Coordinate Transform ═══

export function screenToWorld(
  sx: number,
  sy: number,
  camera: Camera,
  cw: number,
  ch: number,
): { x: number; y: number } {
  return {
    x: (sx - cw / 2) / camera.zoom + camera.x,
    y: (sy - ch / 2) / camera.zoom + camera.y,
  };
}

// ═══ Arrowhead ═══

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  fromX: number,
  fromY: number,
  size: number,
  color: string,
): void {
  const angle = Math.atan2(tipY - fromY, tipX - fromX);
  const halfSpread = Math.PI / 7;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - size * Math.cos(angle - halfSpread), tipY - size * Math.sin(angle - halfSpread));
  ctx.lineTo(tipX - size * Math.cos(angle + halfSpread), tipY - size * Math.sin(angle + halfSpread));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// ═══ Rounded Rect Helper ═══

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// ═══ Route Edge Drawing ═══

function drawRouteEdge(
  ctx: CanvasRenderingContext2D,
  edge: LayoutedEdge,
  nodes: LayoutedNode[],
  alpha: number,
): void {
  if (alpha <= 0) return;

  const src = nodes.find((n) => n.id === edge.source);
  const tgt = nodes.find((n) => n.id === edge.target);
  if (!src || !tgt) return;

  const style = edge.isPrimary ? ROUTE_STYLES.primary : ROUTE_STYLES.alternative;

  const sx = src.x + src.width;
  const sy = src.y + src.height / 2;
  const tx = tgt.x;
  const ty = tgt.y + tgt.height / 2;

  ctx.save();
  ctx.globalAlpha = alpha * style.alpha;

  if (style.glowBlur > 0) {
    ctx.shadowColor = style.color;
    ctx.shadowBlur = style.glowBlur;
  }

  ctx.strokeStyle = style.color;
  ctx.lineWidth = style.width;
  ctx.setLineDash(style.dash);

  let lastCX: number;
  let lastCY: number;

  ctx.beginPath();
  ctx.moveTo(sx, sy);

  if (edge.points.length >= 3) {
    const pts = edge.points;
    ctx.bezierCurveTo(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y);
    for (let i = 3; i < pts.length; i += 3) {
      const rem = pts.length - i;
      if (rem >= 3) {
        ctx.bezierCurveTo(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, pts[i + 2].x, pts[i + 2].y);
      } else if (rem === 2) {
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      } else {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
    }
    const last = pts[pts.length - 1];
    const dxF = tx - last.x;
    ctx.bezierCurveTo(last.x + dxF * 0.4, last.y, last.x + dxF * 0.6, ty, tx, ty);
    lastCX = last.x + dxF * 0.6;
    lastCY = ty;
  } else {
    const dx = tx - sx;
    const cp1x = sx + dx * 0.4;
    const cp2x = sx + dx * 0.6;
    ctx.bezierCurveTo(cp1x, sy, cp2x, ty, tx, ty);
    lastCX = cp2x;
    lastCY = ty;
  }

  ctx.stroke();

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;

  const arrowSize = edge.isPrimary ? 10 : 7;
  ctx.globalAlpha = alpha;
  drawArrowHead(ctx, tx, ty, lastCX, lastCY, arrowSize, style.color);

  // Edge label pill
  const midX = (sx + tx) / 2;
  const midY = (sy + ty) / 2;
  const modeLabels: Record<string, string> = {
    flight: "FLT", train: "TRN", bus: "BUS", ferry: "SHP", drive: "CAR",
  };
  const modeLabel = modeLabels[edge.mode] ?? edge.mode.toUpperCase().slice(0, 3);
  const labelText = `${modeLabel}  $${edge.cost}  ${edge.duration}`;

  ctx.font = "10px sans-serif";
  const metrics = ctx.measureText(labelText);
  const padH = 6;
  const padV = 4;
  const pillW = metrics.width + padH * 2;
  const pillH = 14 + padV * 2;

  ctx.globalAlpha = alpha * 0.85;
  roundedRect(ctx, midX - pillW / 2, midY - pillH / 2, pillW, pillH, 4);
  ctx.fillStyle = "#1a1a1a";
  ctx.fill();
  ctx.strokeStyle = "#333333";
  ctx.lineWidth = 0.5;
  ctx.setLineDash([]);
  ctx.stroke();

  ctx.globalAlpha = alpha;
  ctx.fillStyle = style.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(labelText, midX, midY);

  ctx.setLineDash([]);
  ctx.restore();
}

// ═══ Branch Edge Drawing (city → sub-node) ═══

function drawBranchEdge(
  ctx: CanvasRenderingContext2D,
  branch: BranchEdge,
  nodes: LayoutedNode[],
  subNodes: LayoutedSubNode[],
  alpha: number,
): void {
  if (alpha <= 0) return;

  const parent = nodes.find((n) => n.id === branch.parentId);
  const child = subNodes.find((s) => s.id === branch.childId);
  if (!parent || !child) return;

  const sx = parent.x + parent.width;
  const sy = parent.y + parent.height / 2;
  const tx = child.x;
  const ty = child.y + child.height / 2;
  const color = BRANCH_COLORS[branch.kind] ?? "#666";

  ctx.save();
  ctx.globalAlpha = alpha * 0.5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);

  // Simple cubic bezier
  const dx = tx - sx;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.bezierCurveTo(sx + dx * 0.5, sy, tx - dx * 0.3, ty, tx, ty);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.restore();
}

// ═══ Main Draw Function (edges only — nodes are DOM) ═══

export function drawEdges(
  ctx: CanvasRenderingContext2D,
  nodes: LayoutedNode[],
  subNodes: LayoutedSubNode[],
  edges: LayoutedEdge[],
  branchEdges: BranchEdge[],
  camera: Camera,
  canvasWidth: number,
  canvasHeight: number,
  animationProgress: number,
): void {
  const progress = Math.min(Math.max(animationProgress, 0), 1);
  const totalNodes = nodes.length;

  // Node visibility by animation progress
  const nodeAlphas = new Map<string, number>();
  for (let i = 0; i < totalNodes; i++) {
    const start = i / totalNodes;
    const end = (i + 1) / totalNodes;
    const a = Math.min(Math.max((progress - start) / (end - start), 0), 1);
    nodeAlphas.set(nodes[i].id, a);
  }

  ctx.save();
  ctx.translate(canvasWidth / 2, canvasHeight / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // Alternative route edges (behind)
  for (const edge of edges) {
    if (edge.isPrimary) continue;
    const srcA = nodeAlphas.get(edge.source) ?? 0;
    const tgtA = nodeAlphas.get(edge.target) ?? 0;
    drawRouteEdge(ctx, edge, nodes, Math.min(srcA, tgtA));
  }

  // Primary route edges (on top)
  for (const edge of edges) {
    if (!edge.isPrimary) continue;
    const srcA = nodeAlphas.get(edge.source) ?? 0;
    const tgtA = nodeAlphas.get(edge.target) ?? 0;
    drawRouteEdge(ctx, edge, nodes, Math.min(srcA, tgtA));
  }

  // Branch edges (city → sub-nodes)
  for (const branch of branchEdges) {
    const parentA = nodeAlphas.get(branch.parentId) ?? 0;
    drawBranchEdge(ctx, branch, nodes, subNodes, parentA);
  }

  ctx.restore();
}
