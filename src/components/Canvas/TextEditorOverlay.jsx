import { useEffect, useRef, useState } from "react";

const TextEditorOverlay = ({ element, rect, scale, onCommit }) => {
  const [value, setValue] = useState(element.text);
  const ref = useRef(null);

  useEffect(() => {
    // Deferred: focusing synchronously loses the race with the browser's
    // own post-mousedown focus shift (it targets the canvas, which isn't
    // focusable, and blurs whatever we focused during the same event).
    const timer = setTimeout(() => {
      ref.current?.focus();
      ref.current?.select();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!rect) return null;

  const isSticky = element.type === "sticky";
  const fontSize = (element.fontSize || 16) * scale;

  const style = {
    position: "absolute",
    top: rect.y,
    left: rect.x,
    width: rect.width,
    height: rect.height,
    fontSize,
    lineHeight: 1.25,
    padding: isSticky ? 14 * scale : 0,
    border: isSticky ? "none" : "1px dashed var(--accent)",
    outline: "none",
    resize: "none",
    background: isSticky ? "transparent" : "rgba(255,255,255,0.85)",
    color: isSticky ? "#3d3d1f" : element.fill,
    fontFamily: "inherit",
    overflow: "hidden",
    zIndex: 50,
  };

  const commit = () => onCommit(value);

  return (
    <textarea
      ref={ref}
      value={value}
      style={style}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.target.blur();
        } else if (e.key === "Enter" && !e.shiftKey && !isSticky) {
          e.preventDefault();
          e.target.blur();
        }
      }}
    />
  );
};

export default TextEditorOverlay;
