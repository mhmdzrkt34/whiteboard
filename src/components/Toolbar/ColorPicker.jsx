import { useEffect, useRef, useState } from "react";

const SWATCHES = [
  "#1e1e1e",
  "#495057",
  "#e03131",
  "#f08c00",
  "#f5c518",
  "#2f9e44",
  "#0ca678",
  "#1971c2",
  "#4263eb",
  "#7048e8",
  "#d6336c",
];

const ColorPicker = ({ color, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div className="color-picker" ref={ref}>
      <button
        className="toolbar__swatch"
        style={{ background: color }}
        onClick={() => setOpen((v) => !v)}
        title="Color"
      />
      {open && (
        <div className="color-picker__popover">
          <div className="color-picker__grid">
            {SWATCHES.map((c) => (
              <button
                key={c}
                className="color-picker__cell"
                style={{
                  background: c,
                  outline: c === color ? "2px solid var(--accent)" : "none",
                }}
                onClick={() => {
                  onChange(c);
                  setOpen(false);
                }}
              />
            ))}
          </div>
          <label className="color-picker__custom">
            <span>Custom</span>
            <input type="color" value={color} onChange={(e) => onChange(e.target.value)} />
          </label>
        </div>
      )}
    </div>
  );
};

export default ColorPicker;
