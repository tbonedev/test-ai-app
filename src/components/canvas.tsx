"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  Camera,
  ChatMessage,
  LayoutedNode,
  LayoutedSubNode,
  LayoutedEdge,
  BranchEdge,
  TripPlanResponse,
} from "@/lib/types";
import { planTrip, modifyNode } from "@/lib/ai-client";
import { computeLayout, computeGraphBounds } from "@/lib/graph-layout";
import { drawEdges } from "@/lib/canvas-renderer";
import ChatWindow from "@/components/chat-window";
import StartButton from "@/components/start-button";
import NodePopover from "@/components/node-popover";
import GraphNode from "@/components/graph-node";
import SubNode from "@/components/sub-node";

// ═══ Canvas constants ═══
const BG = "#1e1e1e";
const DOT_COLOR = "rgba(255,255,255,0.08)";
const DOT_RADIUS = 1;
const DOT_SPACING = 24;
const ANIM_DURATION = 2000;
const DRAG_THRESHOLD = 4;

// ═══ World → Screen transform ═══
function worldToScreen(
  wx: number,
  wy: number,
  cam: Camera,
  cw: number,
  ch: number,
): { x: number; y: number } {
  return {
    x: (wx - cam.x) * cam.zoom + cw / 2,
    y: (wy - cam.y) * cam.zoom + ch / 2,
  };
}

export function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);

  // ─── Camera ───
  const cameraRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
  const [cam, setCam] = useState<Camera>({ x: 0, y: 0, zoom: 1 });

  // ─── Graph data (refs for RAF, state for DOM nodes) ───
  const nodesRef = useRef<LayoutedNode[]>([]);
  const subNodesRef = useRef<LayoutedSubNode[]>([]);
  const edgesRef = useRef<LayoutedEdge[]>([]);
  const branchEdgesRef = useRef<BranchEdge[]>([]);
  const animStartRef = useRef<number | null>(null);
  const tripDataRef = useRef<TripPlanResponse | null>(null);

  const [nodes, setNodes] = useState<LayoutedNode[]>([]);
  const [subNodes, setSubNodes] = useState<LayoutedSubNode[]>([]);

  // ─── Interaction refs ───
  const draggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const downPosRef = useRef({ x: 0, y: 0 });
  const didDragRef = useRef(false);

  // ─── UI state ───
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasTrip, setHasTrip] = useState(false);
  const [selectedNode, setSelectedNode] = useState<LayoutedNode | null>(null);
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 });
  const [modifyLoading, setModifyLoading] = useState(false);

  // ═══ Canvas draw loop (dot grid + edges only) ═══
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const c = cameraRef.current;

    // Background
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);

    // Dot grid
    const spacing = DOT_SPACING * c.zoom;
    if (spacing >= 4) {
      const originSX = w / 2 - c.x * c.zoom;
      const originSY = h / 2 - c.y * c.zoom;
      const offsetX = ((originSX % spacing) + spacing) % spacing;
      const offsetY = ((originSY % spacing) + spacing) % spacing;

      ctx.fillStyle = DOT_COLOR;
      const dotR = DOT_RADIUS * Math.min(c.zoom, 1.5);
      for (let x = offsetX; x < w; x += spacing) {
        for (let y = offsetY; y < h; y += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Edges (route + branch)
    const currentNodes = nodesRef.current;
    const currentSubNodes = subNodesRef.current;
    const currentEdges = edgesRef.current;
    const currentBranches = branchEdgesRef.current;

    if (currentNodes.length > 0) {
      let progress = 1;
      if (animStartRef.current !== null) {
        progress = Math.min(
          (performance.now() - animStartRef.current) / ANIM_DURATION,
          1,
        );
        if (progress >= 1) animStartRef.current = null;
      }
      drawEdges(
        ctx,
        currentNodes,
        currentSubNodes,
        currentEdges,
        currentBranches,
        c,
        w,
        h,
        progress,
      );
    }
  }, []);

  // ═══ RAF loop ═══
  useEffect(() => {
    const loop = () => {
      draw();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  // ═══ Camera update helper (syncs ref + state for DOM nodes) ═══
  const updateCamera = useCallback((newCam: Camera) => {
    cameraRef.current = newCam;
    setCam(newCam);
  }, []);

  // ═══ Pointer handlers (pan) ═══
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    draggingRef.current = true;
    didDragRef.current = false;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    downPosRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingRef.current) return;

      const dx = e.clientX - lastPosRef.current.x;
      const dy = e.clientY - lastPosRef.current.y;
      lastPosRef.current = { x: e.clientX, y: e.clientY };

      const totalDx = e.clientX - downPosRef.current.x;
      const totalDy = e.clientY - downPosRef.current.y;
      if (Math.abs(totalDx) > DRAG_THRESHOLD || Math.abs(totalDy) > DRAG_THRESHOLD) {
        didDragRef.current = true;
      }

      const c = cameraRef.current;
      updateCamera({
        x: c.x - dx / c.zoom,
        y: c.y - dy / c.zoom,
        zoom: c.zoom,
      });

      const canvas = canvasRef.current;
      if (canvas) canvas.style.cursor = "grabbing";
    },
    [updateCamera],
  );

  const onPointerUp = useCallback(() => {
    draggingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) canvas.style.cursor = "grab";
  }, []);

  // ═══ Zoom toward cursor ═══
  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const c = cameraRef.current;
      const factor = e.deltaY > 0 ? 0.92 : 1 / 0.92;
      const newZoom = Math.min(Math.max(c.zoom * factor, 0.1), 8);

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const wx = (mx - rect.width / 2) / c.zoom + c.x;
        const wy = (my - rect.height / 2) / c.zoom + c.y;
        updateCamera({
          x: wx - (mx - rect.width / 2) / newZoom,
          y: wy - (my - rect.height / 2) / newZoom,
          zoom: newZoom,
        });
      }
      setSelectedNode(null);
    },
    [updateCamera],
  );

  // ═══ Center camera on graph ═══
  const centerOnGraph = useCallback(
    (layoutNodes: LayoutedNode[], layoutSubNodes: LayoutedSubNode[]) => {
      const canvas = canvasRef.current;
      if (!canvas || layoutNodes.length === 0) return;

      const bounds = computeGraphBounds(layoutNodes, layoutSubNodes);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const padding = 120;
      const zoom = Math.min(
        w / (bounds.width + padding * 2),
        h / (bounds.height + padding * 2),
        1.5,
      );
      updateCamera({
        x: bounds.centerX,
        y: bounds.centerY,
        zoom: Math.max(zoom, 0.2),
      });
    },
    [updateCamera],
  );

  // ═══ Node click handler (from DOM nodes) ═══
  const handleNodeClick = useCallback(
    (node: LayoutedNode) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const c = cameraRef.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const screen = worldToScreen(
        node.x + node.width,
        node.y + node.height / 2,
        c,
        w,
        h,
      );
      setSelectedNode(node);
      setPopoverPos({ x: screen.x, y: screen.y });
    },
    [],
  );

  // ═══ Plan trip ═══
  const handleSendQuery = useCallback(
    async (query: string) => {
      setLoading(true);
      setError(null);
      setSelectedNode(null);
      setMessages((prev) => [
        ...prev,
        { role: "user", content: query, timestamp: Date.now() },
      ]);

      try {
        const data = await planTrip(query);
        const layout = computeLayout(data);

        nodesRef.current = layout.nodes;
        subNodesRef.current = layout.subNodes;
        edgesRef.current = layout.edges;
        branchEdgesRef.current = layout.branchEdges;
        tripDataRef.current = data;
        animStartRef.current = performance.now();

        setNodes(layout.nodes);
        setSubNodes(layout.subNodes);
        setHasTrip(true);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Found ${data.routes.length} routes for "${data.tripTitle}"! Best route: $${data.routes.find((r) => r.isPrimary)?.totalCost ?? "N/A"}.`,
            timestamp: Date.now(),
          },
        ]);

        centerOnGraph(layout.nodes, layout.subNodes);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [centerOnGraph],
  );

  // ═══ Modify node ═══
  const handleModifyNode = useCallback(
    async (query: string) => {
      if (!selectedNode || !tripDataRef.current) return;

      setModifyLoading(true);
      try {
        const data = await modifyNode(
          tripDataRef.current,
          selectedNode.label,
          query,
        );
        const layout = computeLayout(data);

        nodesRef.current = layout.nodes;
        subNodesRef.current = layout.subNodes;
        edgesRef.current = layout.edges;
        branchEdgesRef.current = layout.branchEdges;
        tripDataRef.current = data;
        animStartRef.current = performance.now();

        setNodes(layout.nodes);
        setSubNodes(layout.subNodes);
        setSelectedNode(null);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Updated "${selectedNode.label}" — ${query}`,
            timestamp: Date.now(),
          },
        ]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Modification failed";
        setError(msg);
      } finally {
        setModifyLoading(false);
      }
    },
    [selectedNode],
  );

  // ═══ Viewport dimensions ═══
  const vw = typeof window !== "undefined" ? window.innerWidth : 1920;
  const vh = typeof window !== "undefined" ? window.innerHeight : 1080;

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh", overflow: "hidden" }}>
      {/* Canvas layer: dot grid + edges */}
      <canvas
        ref={canvasRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onWheel={onWheel}
        style={{
          display: "block",
          width: "100vw",
          height: "100vh",
          cursor: "grab",
          touchAction: "none",
        }}
      />

      {/* DOM node layer: positioned with camera transform */}
      {nodes.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            willChange: "transform",
          }}
        >
          {/* City nodes */}
          {nodes.map((node, i) => {
            const screen = worldToScreen(node.x, node.y, cam, vw, vh);
            return (
              <div
                key={node.id}
                style={{
                  position: "absolute",
                  left: screen.x,
                  top: screen.y,
                  transform: `scale(${cam.zoom})`,
                  transformOrigin: "top left",
                  pointerEvents: "auto",
                }}
              >
                <GraphNode
                  node={node}
                  onClick={handleNodeClick}
                  animationDelay={i * 150}
                />
              </div>
            );
          })}

          {/* Sub-nodes */}
          {subNodes.map((sub, i) => {
            const screen = worldToScreen(sub.x, sub.y, cam, vw, vh);
            return (
              <div
                key={sub.id}
                style={{
                  position: "absolute",
                  left: screen.x,
                  top: screen.y,
                  transform: `scale(${cam.zoom})`,
                  transformOrigin: "top left",
                  pointerEvents: "auto",
                }}
              >
                <SubNode
                  subNode={sub}
                  onClick={() => {
                    // Find parent node and open its popover
                    const parent = nodes.find((n) => n.id === sub.parentId);
                    if (parent) handleNodeClick(parent);
                  }}
                  animationDelay={i * 80 + 400}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* UI overlays */}
      <StartButton onClick={() => setChatOpen(true)} visible={!hasTrip} />

      <ChatWindow
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onSend={handleSendQuery}
        messages={messages}
        loading={loading}
        error={error}
      />

      <NodePopover
        node={selectedNode}
        screenX={popoverPos.x}
        screenY={popoverPos.y}
        onClose={() => setSelectedNode(null)}
        onModify={handleModifyNode}
        loading={modifyLoading}
      />
    </div>
  );
}
