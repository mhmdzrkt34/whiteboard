import { Line, Rect, Ellipse, Arrow, Text, Group, Image as KonvaImage } from "react-konva";
import useHTMLImage from "../../hooks/useHTMLImage";
import { useBoardStore } from "../../store/useBoardStore";

const ElementRenderer = ({
  el,
  tool,
  shapeRef,
  onSelect,
  onDblClick,
  onDragStart,
  onDragMove,
  onDragEnd,
}) => {
  const selectable = tool === "select";
  const image = useHTMLImage(el.type === "image" ? el.src : null);

  const handleClick = (e) => {
    if (!selectable) return;
    e.cancelBubble = true;
    onSelect(el.id, e.evt.shiftKey);
  };

  const handleTransformEnd = (extra) => (e) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scaleX(1);
    node.scaleY(1);
    const store = useBoardStore.getState();
    store.pushHistory();
    store.updateElement(el.id, extra(node, scaleX, scaleY));
    store.commitElementChange();
  };

  const common = {
    id: el.id,
    draggable: selectable,
    onClick: handleClick,
    onTap: handleClick,
    onDblClick: () => selectable && (el.type === "text" || el.type === "sticky") && onDblClick(el.id),
    onDragStart: (e) => {
      e.cancelBubble = true;
      onDragStart(el.id, e);
    },
    onDragMove: (e) => {
      e.cancelBubble = true;
      onDragMove(el.id, e);
    },
    onDragEnd: (e) => {
      e.cancelBubble = true;
      onDragEnd(el.id, e);
    },
    ref: shapeRef,
  };

  if (el.type === "pen") {
    return (
      <Line
        {...common}
        x={el.x}
        y={el.y}
        points={el.points}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        lineCap="round"
        lineJoin="round"
        tension={0.35}
        hitStrokeWidth={Math.max(16, el.strokeWidth + 10)}
      />
    );
  }

  if (el.type === "line") {
    return (
      <Line
        {...common}
        x={el.x}
        y={el.y}
        points={el.points}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        lineCap="round"
        hitStrokeWidth={Math.max(16, el.strokeWidth + 10)}
      />
    );
  }

  if (el.type === "arrow") {
    return (
      <Arrow
        {...common}
        x={el.x}
        y={el.y}
        points={el.points}
        stroke={el.stroke}
        fill={el.stroke}
        strokeWidth={el.strokeWidth}
        pointerLength={8 + el.strokeWidth * 2}
        pointerWidth={8 + el.strokeWidth * 2}
        hitStrokeWidth={Math.max(16, el.strokeWidth + 10)}
      />
    );
  }

  if (el.type === "rectangle") {
    return (
      <Rect
        {...common}
        x={el.x}
        y={el.y}
        width={el.width}
        height={el.height}
        rotation={el.rotation || 0}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        fill={el.fill || "transparent"}
        cornerRadius={4}
        onTransformEnd={handleTransformEnd((node, scaleX, scaleY) => ({
          x: node.x(),
          y: node.y(),
          width: Math.max(8, el.width * scaleX),
          height: Math.max(8, el.height * scaleY),
          rotation: node.rotation(),
        }))}
      />
    );
  }

  if (el.type === "circle") {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    return (
      <Ellipse
        {...common}
        x={cx}
        y={cy}
        radiusX={Math.max(1, el.width / 2)}
        radiusY={Math.max(1, el.height / 2)}
        rotation={el.rotation || 0}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        fill={el.fill || "transparent"}
        onTransformEnd={handleTransformEnd((node, scaleX, scaleY) => {
          const newRx = node.radiusX() * scaleX;
          const newRy = node.radiusY() * scaleY;
          return {
            x: node.x() - newRx,
            y: node.y() - newRy,
            width: Math.max(8, newRx * 2),
            height: Math.max(8, newRy * 2),
            rotation: node.rotation(),
          };
        })}
      />
    );
  }

  if (el.type === "text") {
    return (
      <Text
        {...common}
        x={el.x}
        y={el.y}
        width={el.width}
        text={el.text}
        fontSize={el.fontSize}
        fill={el.fill}
        rotation={el.rotation || 0}
        onTransformEnd={handleTransformEnd((node, scaleX, scaleY) => ({
          x: node.x(),
          y: node.y(),
          width: Math.max(20, el.width * scaleX),
          fontSize: Math.max(8, Math.round(el.fontSize * scaleY)),
          rotation: node.rotation(),
        }))}
      />
    );
  }

  if (el.type === "sticky") {
    return (
      <Group
        {...common}
        x={el.x}
        y={el.y}
        rotation={el.rotation || 0}
        onTransformEnd={handleTransformEnd((node, scaleX, scaleY) => ({
          x: node.x(),
          y: node.y(),
          width: Math.max(60, el.width * scaleX),
          height: Math.max(60, el.height * scaleY),
          rotation: node.rotation(),
        }))}
      >
        <Rect
          width={el.width}
          height={el.height}
          fill={el.fill}
          cornerRadius={2}
          shadowColor="rgba(0,0,0,0.25)"
          shadowBlur={8}
          shadowOffsetY={4}
          shadowOpacity={0.5}
        />
        <Text
          text={el.text}
          width={el.width}
          height={el.height}
          padding={14}
          fontSize={el.fontSize}
          fill="#3d3d1f"
          align="left"
          verticalAlign="top"
        />
      </Group>
    );
  }

  if (el.type === "image") {
    if (!image) return null;
    return (
      <KonvaImage
        {...common}
        x={el.x}
        y={el.y}
        width={el.width}
        height={el.height}
        rotation={el.rotation || 0}
        image={image}
        onTransformEnd={handleTransformEnd((node, scaleX, scaleY) => ({
          x: node.x(),
          y: node.y(),
          width: Math.max(20, el.width * scaleX),
          height: Math.max(20, el.height * scaleY),
          rotation: node.rotation(),
        }))}
      />
    );
  }

  return null;
};

export default ElementRenderer;
