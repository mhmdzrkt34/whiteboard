// Converts a Konva node's live position back into the element's stored
// {x, y} (top-left) once a drag/transform settles. Circle nodes are
// centered (Konva Ellipse), everything else stores its top-left directly.
export function nodeToElementXY(type, node, el) {
  if (type === "circle") {
    return { x: node.x() - el.width / 2, y: node.y() - el.height / 2 };
  }
  return { x: node.x(), y: node.y() };
}

export function getElementBounds(el) {
  if (el.type === "pen" || el.type === "line" || el.type === "arrow") {
    const xs = [];
    const ys = [];
    for (let i = 0; i < el.points.length; i += 2) {
      xs.push(el.points[i]);
      ys.push(el.points[i + 1]);
    }
    return {
      x: el.x + Math.min(...xs),
      y: el.y + Math.min(...ys),
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys),
    };
  }
  return { x: el.x, y: el.y, width: el.width, height: el.height };
}
