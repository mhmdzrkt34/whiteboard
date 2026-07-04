import { useCallback, useEffect, useRef, useState } from "react";
import { Stage, Layer, Transformer, Rect as KonvaRect } from "react-konva";
import { useBoardStore, getCurrentPage } from "../../store/useBoardStore";
import { stageRef as sharedStageRef } from "../../store/stageRef";
import { uid } from "../../utils/id";
import { snap, GRID_SIZE } from "../../utils/geometry";
import ElementRenderer from "./ElementRenderer";
import { nodeToElementXY, getElementBounds } from "../../utils/elementGeometry";
import TextEditorOverlay from "./TextEditorOverlay";
import ZoomControls from "./ZoomControls";
import "./Canvas.css";

const RESIZABLE_TYPES = ["rectangle", "circle", "sticky", "text", "image"];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const rectsIntersect = (a, b) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

const Canvas = () => {
  const pages = useBoardStore((s) => s.pages);
  const currentPageId = useBoardStore((s) => s.currentPageId);
  const tool = useBoardStore((s) => s.tool);
  const setTool = useBoardStore((s) => s.setTool);
  const color = useBoardStore((s) => s.color);
  const thickness = useBoardStore((s) => s.thickness);
  const selectedIds = useBoardStore((s) => s.selectedIds);
  const selectOnly = useBoardStore((s) => s.selectOnly);
  const toggleSelected = useBoardStore((s) => s.toggleSelected);
  const setSelectedIds = useBoardStore((s) => s.setSelectedIds);
  const clearSelection = useBoardStore((s) => s.clearSelection);
  const editingId = useBoardStore((s) => s.editingId);
  const setEditingId = useBoardStore((s) => s.setEditingId);
  const background = useBoardStore((s) => s.background);
  const showGrid = useBoardStore((s) => s.showGrid);
  const snapToGrid = useBoardStore((s) => s.snapToGrid);
  const addElement = useBoardStore((s) => s.addElement);
  const updateElement = useBoardStore((s) => s.updateElement);
  const setViewport = useBoardStore((s) => s.setViewport);

  const page = getCurrentPage({ pages, currentPageId });
  const elements = page.elements;

  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const layerRef = useRef(null);
  const trRef = useRef(null);
  const shapeRefs = useRef({});

  const [size, setSize] = useState({ width: 0, height: 0 });
  // Read once, non-reactively: this only seeds initial state. Subscribing to
  // it reactively would re-render Canvas (and reset every shape's controlled
  // x/y props) whenever the debounced viewport-persist below fires — a plain
  // timer that can land mid-drag and fight Konva's own drag tracking.
  const [scale, setScale] = useState(() => useBoardStore.getState().viewport.scale);
  const [stagePos, setStagePos] = useState(() => {
    const v = useBoardStore.getState().viewport;
    return { x: v.x, y: v.y };
  });
  const [panMode, setPanMode] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [draft, setDraft] = useState(null);
  const [editingRect, setEditingRect] = useState(null);
  const [selectionBox, setSelectionBox] = useState(null);

  const isDrawing = useRef(false);
  const isErasing = useRef(false);
  const isSelecting = useRef(false);
  const startPoint = useRef({ x: 0, y: 0 });
  const pendingEditId = useRef(null);
  const dragSession = useRef(null);

  const isPanning = panMode || spaceHeld;

  // size the stage to its wrapper
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    sharedStageRef.current = stageRef.current;
    const container = stageRef.current?.container();
    if (container) container.removeAttribute("tabindex");
  }, [size]);

  // persist pan/zoom a moment after it settles, so a refresh lands on the
  // same view instead of resetting to 100%/origin every time
  useEffect(() => {
    const timer = setTimeout(() => {
      setViewport({ scale, x: stagePos.x, y: stagePos.y });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, stagePos.x, stagePos.y]);

  // space bar temporary pan
  useEffect(() => {
    const down = (e) => {
      if (e.code === "Space" && !e.repeat) {
        const tag = e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        setSpaceHeld(true);
      }
    };
    const up = (e) => {
      if (e.code === "Space") setSpaceHeld(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const zoomBy = useCallback(
    (factor) => {
      const oldScale = scale;
      const newScale = clamp(oldScale * factor, 0.1, 4);
      const center = { x: size.width / 2, y: size.height / 2 };
      const pointTo = {
        x: (center.x - stagePos.x) / oldScale,
        y: (center.y - stagePos.y) / oldScale,
      };
      setScale(newScale);
      setStagePos({
        x: center.x - pointTo.x * newScale,
        y: center.y - pointTo.y * newScale,
      });
    },
    [scale, size, stagePos]
  );

  const zoomTo = useCallback(
    (value) => {
      zoomBy(value / scale);
    },
    [scale, zoomBy]
  );

  const resetView = useCallback(() => {
    setScale(1);
    setStagePos({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const handler = () => resetView();
    window.addEventListener("wb:reset-view", handler);
    return () => window.removeEventListener("wb:reset-view", handler);
  }, [resetView]);

  // add image dropped from the toolbar's image tool
  useEffect(() => {
    const handler = (e) => {
      const src = e.detail;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 320;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = img.width * ratio;
        const height = img.height * ratio;
        const center = { x: (size.width / 2 - stagePos.x) / scale, y: (size.height / 2 - stagePos.y) / scale };
        const el = {
          id: uid(),
          type: "image",
          x: center.x - width / 2,
          y: center.y - height / 2,
          width,
          height,
          rotation: 0,
          src,
        };
        addElement(el);
        setTool("select");
        selectOnly(el.id);
      };
      img.src = src;
    };
    window.addEventListener("wb:add-image", handler);
    return () => window.removeEventListener("wb:add-image", handler);
  }, [addElement, scale, size, stagePos, setTool, selectOnly]);

  const handleWheel = (e) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (e.evt.ctrlKey || e.evt.metaKey) {
      const pointer = stage.getPointerPosition();
      const oldScale = scale;
      const scaleBy = 1.05;
      const direction = e.evt.deltaY > 0 ? -1 : 1;
      let newScale = direction > 0 ? oldScale / scaleBy : oldScale * scaleBy;
      newScale = clamp(newScale, 0.1, 4);
      const pointTo = {
        x: (pointer.x - stagePos.x) / oldScale,
        y: (pointer.y - stagePos.y) / oldScale,
      };
      setScale(newScale);
      setStagePos({
        x: pointer.x - pointTo.x * newScale,
        y: pointer.y - pointTo.y * newScale,
      });
    } else {
      setStagePos((p) => ({ x: p.x - e.evt.deltaX, y: p.y - e.evt.deltaY }));
    }
  };

  const eraseAt = (pos) => {
    if (!pos) return;
    const layer = layerRef.current;
    let node = layer.getIntersection(pos);
    while (node && !node.id() && node.getParent) node = node.getParent();
    const id = node?.id?.();
    if (id) useBoardStore.getState().removeElement(id);
  };

  const handleStageMouseDown = (e) => {
    const stage = stageRef.current;
    const clickedOnEmpty = e.target === stage;

    if (isPanning) return;

    if (tool === "select") {
      if (clickedOnEmpty) {
        const pos = stage.getRelativePointerPosition();
        isSelecting.current = true;
        startPoint.current = pos;
        setSelectionBox({ x: pos.x, y: pos.y, width: 0, height: 0 });
      }
      return;
    }

    if (tool === "eraser") {
      isErasing.current = true;
      useBoardStore.getState().pushHistory();
      eraseAt(stage.getPointerPosition());
      return;
    }

    const pos = stage.getRelativePointerPosition();
    const sx = snap(pos.x, snapToGrid);
    const sy = snap(pos.y, snapToGrid);

    if (tool === "pen") {
      isDrawing.current = true;
      setDraft({ id: uid(), type: "pen", x: pos.x, y: pos.y, points: [0, 0], stroke: color, strokeWidth: thickness });
      return;
    }

    if (tool === "rectangle" || tool === "circle") {
      isDrawing.current = true;
      startPoint.current = { x: sx, y: sy };
      setDraft({
        id: uid(),
        type: tool,
        x: sx,
        y: sy,
        width: 0,
        height: 0,
        stroke: color,
        strokeWidth: thickness,
        fill: "transparent",
        rotation: 0,
      });
      return;
    }

    if (tool === "line" || tool === "arrow") {
      isDrawing.current = true;
      startPoint.current = { x: sx, y: sy };
      setDraft({
        id: uid(),
        type: tool,
        x: 0,
        y: 0,
        points: [sx, sy, sx, sy],
        stroke: color,
        strokeWidth: thickness,
      });
      return;
    }

    if (tool === "text") {
      const el = {
        id: uid(),
        type: "text",
        x: sx,
        y: sy,
        width: 220,
        text: "Double-click to edit",
        fontSize: 20,
        fill: color,
        rotation: 0,
      };
      addElement(el);
      setTool("select");
      selectOnly(el.id);
      pendingEditId.current = el.id;
      return;
    }

    if (tool === "sticky") {
      const el = {
        id: uid(),
        type: "sticky",
        x: sx,
        y: sy,
        width: 200,
        height: 200,
        fill: "#fff59d",
        text: "",
        fontSize: 16,
        rotation: 0,
      };
      addElement(el);
      setTool("select");
      selectOnly(el.id);
      pendingEditId.current = el.id;
      return;
    }
  };

  const handleStageMouseMove = () => {
    const stage = stageRef.current;
    if (isErasing.current) {
      eraseAt(stage.getPointerPosition());
      return;
    }
    if (isSelecting.current) {
      const pos = stage.getRelativePointerPosition();
      setSelectionBox({
        x: Math.min(startPoint.current.x, pos.x),
        y: Math.min(startPoint.current.y, pos.y),
        width: Math.abs(pos.x - startPoint.current.x),
        height: Math.abs(pos.y - startPoint.current.y),
      });
      return;
    }
    if (!isDrawing.current || !draft) return;
    const pos = stage.getRelativePointerPosition();

    if (draft.type === "pen") {
      setDraft((d) => ({ ...d, points: [...d.points, pos.x - d.x, pos.y - d.y] }));
    } else if (draft.type === "rectangle" || draft.type === "circle") {
      const x = snap(pos.x, snapToGrid);
      const y = snap(pos.y, snapToGrid);
      setDraft((d) => ({
        ...d,
        x: Math.min(startPoint.current.x, x),
        y: Math.min(startPoint.current.y, y),
        width: Math.abs(x - startPoint.current.x),
        height: Math.abs(y - startPoint.current.y),
      }));
    } else if (draft.type === "line" || draft.type === "arrow") {
      const x = snap(pos.x, snapToGrid);
      const y = snap(pos.y, snapToGrid);
      setDraft((d) => ({ ...d, points: [startPoint.current.x, startPoint.current.y, x, y] }));
    }
  };

  const handleStageMouseUp = () => {
    if (isErasing.current) {
      isErasing.current = false;
      useBoardStore.getState().commitElementChange();
      return;
    }

    if (isSelecting.current) {
      isSelecting.current = false;
      const box = selectionBox;
      setSelectionBox(null);
      if (box && (box.width > 3 || box.height > 3)) {
        const hits = elements.filter((el) => rectsIntersect(getElementBounds(el), box));
        setSelectedIds(hits.map((el) => el.id));
      } else {
        clearSelection();
      }
      return;
    }

    if (!isDrawing.current) return;
    isDrawing.current = false;
    if (draft) {
      const tooSmall =
        (draft.width !== undefined && draft.height !== undefined && draft.width < 3 && draft.height < 3) ||
        (draft.type === "pen" && draft.points.length <= 2) ||
        ((draft.type === "line" || draft.type === "arrow") &&
          Math.hypot(draft.points[2] - draft.points[0], draft.points[3] - draft.points[1]) < 3);
      if (!tooSmall) addElement(draft);
      setDraft(null);
    }
  };

  const handleStageDragEnd = (e) => {
    // Konva drag events bubble up from whatever child shape was actually
    // dragged, so without this guard, moving an element on the canvas would
    // stomp the pan position with that element's own coordinates.
    if (e.target !== stageRef.current) return;
    setStagePos({ x: e.target.x(), y: e.target.y() });
  };

  const handleSelect = (id, shiftKey) => {
    if (shiftKey) {
      toggleSelected(id);
    } else if (!selectedIds.includes(id)) {
      selectOnly(id);
    }
    // clicking an already-selected shape (no shift) keeps the current
    // multi-selection intact so the whole group can be dragged together
  };

  const handleElementDragStart = (id) => {
    useBoardStore.getState().pushHistory();
    const ids = selectedIds.includes(id) && selectedIds.length > 1 ? selectedIds : [id];
    dragSession.current = { ids };
  };

  // Konva's Transformer already moves every attached node together when one
  // of them is dragged (built-in multi-node group-drag), so there's no need
  // to hand-roll delta broadcasting here — that actively fights it and
  // produces feedback-loop drift. We just read back each node's settled
  // position on drag end.
  const handleElementDragMove = () => {};

  const handleElementDragEnd = (id) => {
    const session = dragSession.current;
    const ids = session ? session.ids : [id];
    ids.forEach((eid) => {
      const node = shapeRefs.current[eid];
      const el = elements.find((x) => x.id === eid);
      if (!node || !el) return;
      const xy = nodeToElementXY(el.type, node, el);
      updateElement(eid, { x: snap(xy.x, snapToGrid), y: snap(xy.y, snapToGrid) });
    });
    dragSession.current = null;
    useBoardStore.getState().commitElementChange();
  };

  // attach transformer to the selected node(s)
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const nodes = selectedIds.map((id) => shapeRefs.current[id]).filter(Boolean);
    if (nodes.length) {
      tr.nodes(nodes);
      const resizable =
        nodes.length === 1 &&
        elements.find((e) => e.id === selectedIds[0] && RESIZABLE_TYPES.includes(e.type));
      tr.resizeEnabled(!!resizable);
      tr.rotateEnabled(!!resizable);
      tr.getLayer()?.batchDraw();
    } else {
      tr.nodes([]);
    }
  }, [selectedIds, elements]);

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!document.fullscreenElement) el.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  const editingElement = editingId ? elements.find((e) => e.id === editingId) : null;

  const startEditing = (id) => {
    const node = shapeRefs.current[id];
    setEditingRect(node ? node.getClientRect() : null);
    setEditingId(id);
  };

  const commitEdit = (text) => {
    if (editingId) {
      useBoardStore.getState().pushHistory();
      updateElement(editingId, { text });
      useBoardStore.getState().commitElementChange();
    }
    setEditingId(null);
    setEditingRect(null);
  };

  const bgStyle = background
    ? { background: "#ffffff" }
    : {
        backgroundImage:
          "repeating-conic-gradient(#eceef2 0% 25%, #ffffff 0% 50%)",
        backgroundSize: "24px 24px",
      };

  const gridStyle = showGrid
    ? {
        backgroundImage: "radial-gradient(circle, #d3d3da 1px, transparent 1.4px)",
        backgroundSize: `${GRID_SIZE * scale}px ${GRID_SIZE * scale}px`,
        backgroundPosition: `${stagePos.x}px ${stagePos.y}px`,
      }
    : {};

  return (
    <div className={`canvas ${isPanning ? "canvas--pan" : ""}`} ref={containerRef}>
      <div className="canvas__bg" style={bgStyle} />
      <div className="canvas__grid" style={gridStyle} />

      {size.width > 0 && (
        <Stage
          ref={stageRef}
          width={size.width}
          height={size.height}
          x={stagePos.x}
          y={stagePos.y}
          scaleX={scale}
          scaleY={scale}
          draggable={isPanning}
          onDragEnd={handleStageDragEnd}
          onWheel={handleWheel}
          onMouseDown={handleStageMouseDown}
          onMouseMove={handleStageMouseMove}
          onMouseUp={handleStageMouseUp}
          onTouchStart={handleStageMouseDown}
          onTouchMove={handleStageMouseMove}
          onTouchEnd={handleStageMouseUp}
        >
          <Layer ref={layerRef}>
            {elements.map((el) => (
              <ElementRenderer
                key={el.id}
                el={el}
                tool={tool}
                shapeRef={(node) => {
                  if (node) {
                    shapeRefs.current[el.id] = node;
                    if (pendingEditId.current === el.id) {
                      pendingEditId.current = null;
                      setEditingRect(node.getClientRect());
                      setEditingId(el.id);
                    }
                  } else {
                    delete shapeRefs.current[el.id];
                  }
                }}
                onSelect={handleSelect}
                onDblClick={startEditing}
                onDragStart={handleElementDragStart}
                onDragMove={handleElementDragMove}
                onDragEnd={handleElementDragEnd}
              />
            ))}
            {draft && (
              <ElementRenderer
                el={draft}
                tool="none"
                shapeRef={() => {}}
                onSelect={() => {}}
                onDblClick={() => {}}
                onDragStart={() => {}}
                onDragMove={() => {}}
                onDragEnd={() => {}}
              />
            )}
            <Transformer
              ref={trRef}
              rotateAnchorOffset={22}
              borderStroke="#7c5cff"
              anchorStroke="#7c5cff"
              anchorFill="#ffffff"
              anchorSize={9}
              flipEnabled={false}
              ignoreStroke
            />
            {selectionBox && (
              <KonvaRect
                x={selectionBox.x}
                y={selectionBox.y}
                width={selectionBox.width}
                height={selectionBox.height}
                fill="rgba(124,92,255,0.08)"
                stroke="#7c5cff"
                strokeWidth={1 / scale}
                listening={false}
              />
            )}
          </Layer>
        </Stage>
      )}

      {editingElement && editingRect && (
        <TextEditorOverlay element={editingElement} rect={editingRect} scale={scale} onCommit={commitEdit} />
      )}

      <ZoomControls
        scale={scale}
        panMode={panMode}
        onTogglePan={() => setPanMode((v) => !v)}
        onZoomBy={zoomBy}
        onZoomTo={zoomTo}
        onReset={resetView}
        onFullscreen={handleFullscreen}
      />
    </div>
  );
};

export default Canvas;
