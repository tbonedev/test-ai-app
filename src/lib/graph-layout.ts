import dagre from "@dagrejs/dagre";
import type {
  TripPlanResponse,
  LayoutedNode,
  LayoutedSubNode,
  LayoutedEdge,
  BranchEdge,
  SubNodeKind,
  HotelInfo,
  Attraction,
  LocalTransport,
} from "./types";
import {
  NODE_WIDTH,
  NODE_HEIGHT,
  SUB_NODE_WIDTH,
  SUB_NODE_HEIGHT,
  SUB_NODE_SPACING,
  BRANCH_GAP,
} from "./types";

export interface LayoutResult {
  nodes: LayoutedNode[];
  subNodes: LayoutedSubNode[];
  edges: LayoutedEdge[];
  branchEdges: BranchEdge[];
}

export function computeLayout(tripData: TripPlanResponse): LayoutResult {
  const g = new dagre.graphlib.Graph({ multigraph: true });
  g.setGraph({ rankdir: "LR", nodesep: 100, ranksep: 220 });
  g.setDefaultEdgeLabel(() => ({}));

  const locationMap = new Map<string, TripPlanResponse["locations"][number]>();
  for (const loc of tripData.locations) {
    const id = slugify(loc.name);
    locationMap.set(id, loc);
    g.setNode(id, { label: loc.name, width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  interface EdgeMeta {
    source: string;
    target: string;
    isPrimary: boolean;
    routeName: string;
    mode: string;
    cost: number;
    duration: string;
    carrier: string;
  }
  const edgeMetas = new Map<string, EdgeMeta>();

  for (const route of tripData.routes) {
    for (const seg of route.segments) {
      const src = slugify(seg.from);
      const tgt = slugify(seg.to);
      const edgeId = `${route.routeName}::${src}>${tgt}`;
      g.setEdge(src, tgt, {}, edgeId);
      edgeMetas.set(edgeId, {
        source: src,
        target: tgt,
        isPrimary: route.isPrimary,
        routeName: route.routeName,
        mode: seg.mode,
        cost: seg.cost,
        duration: seg.duration,
        carrier: seg.carrier,
      });
    }
  }

  dagre.layout(g);

  // ─── City nodes ───
  const nodes: LayoutedNode[] = [];
  for (const nodeId of g.nodes()) {
    const n = g.node(nodeId);
    if (!n) continue;
    const loc = locationMap.get(nodeId);
    if (!loc) continue;

    nodes.push({
      id: nodeId,
      label: n.label as string,
      type: loc.type,
      country: loc.country,
      x: n.x - NODE_WIDTH / 2,
      y: n.y - NODE_HEIGHT / 2,
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
      stayDuration: loc.stayDuration ?? 1,
      hotels: loc.hotels ?? [],
      localTransport: loc.localTransport ?? [],
      attractions: loc.attractions ?? [],
      dailyBudget: loc.dailyBudget ?? { budget: 0, mid: 0, luxury: 0, currency: "USD" },
      dining: loc.dining ?? {
        streetFoodMeal: 0,
        casualRestaurant: 0,
        fineRestaurant: 0,
        currency: "USD",
        mustTryDishes: [],
      },
    });
  }

  // ─── Route edges ───
  const edges: LayoutedEdge[] = [];
  for (const [edgeId, meta] of edgeMetas) {
    const parts = edgeId.split("::");
    const routeName = parts[0];
    const srcTgt = parts[1].split(">");
    const edgeData = g.edge({ v: srcTgt[0], w: srcTgt[1], name: edgeId });

    edges.push({
      id: edgeId,
      source: meta.source,
      target: meta.target,
      isPrimary: meta.isPrimary,
      routeName,
      mode: meta.mode as LayoutedEdge["mode"],
      cost: meta.cost,
      duration: meta.duration,
      carrier: meta.carrier,
      points: edgeData?.points ?? [],
    });
  }

  // ─── Sub-nodes branching from each city ───
  const subNodes: LayoutedSubNode[] = [];
  const branchEdges: BranchEdge[] = [];

  for (const city of nodes) {
    const items: Array<{
      kind: SubNodeKind;
      label: string;
      detail: string;
      data: HotelInfo | Attraction | LocalTransport;
    }> = [];

    for (const h of city.hotels.slice(0, 3)) {
      items.push({
        kind: "hotel",
        label: h.name,
        detail: `$${h.pricePerNight}/n · ${h.bookingSource}`,
        data: h,
      });
    }
    for (const a of city.attractions.slice(0, 3)) {
      items.push({
        kind: "sight",
        label: a.name,
        detail: a.entryFee === 0 ? "FREE" : `$${a.entryFee}`,
        data: a,
      });
    }
    for (const t of city.localTransport.slice(0, 2)) {
      items.push({
        kind: "transport",
        label: t.mode.charAt(0).toUpperCase() + t.mode.slice(1),
        detail: `$${t.averageCost}/ride`,
        data: t,
      });
    }

    const totalH = items.length * SUB_NODE_HEIGHT + Math.max(0, items.length - 1) * SUB_NODE_SPACING;
    const startX = city.x + city.width + BRANCH_GAP;
    const startY = city.y + city.height / 2 - totalH / 2;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const subId = `${city.id}__${item.kind}_${i}`;
      subNodes.push({
        id: subId,
        parentId: city.id,
        kind: item.kind,
        label: item.label,
        detail: item.detail,
        x: startX,
        y: startY + i * (SUB_NODE_HEIGHT + SUB_NODE_SPACING),
        width: SUB_NODE_WIDTH,
        height: SUB_NODE_HEIGHT,
        data: item.data,
      });
      branchEdges.push({
        id: `branch_${subId}`,
        parentId: city.id,
        childId: subId,
        kind: item.kind,
      });
    }
  }

  return { nodes, subNodes, edges, branchEdges };
}

export function computeGraphBounds(
  nodes: LayoutedNode[],
  subNodes: LayoutedSubNode[],
): { centerX: number; centerY: number; width: number; height: number } {
  if (nodes.length === 0) return { centerX: 0, centerY: 0, width: 0, height: 0 };

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  }
  for (const s of subNodes) {
    minX = Math.min(minX, s.x);
    minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x + s.width);
    maxY = Math.max(maxY, s.y + s.height);
  }

  return {
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
