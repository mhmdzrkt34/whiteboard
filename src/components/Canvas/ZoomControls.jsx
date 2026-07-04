import { useEffect, useRef, useState } from "react";
import { Hand, Minus, Plus, Maximize, ChevronDown } from "lucide-react";
import "./ZoomControls.css";

const PRESETS = [50, 75, 100, 125, 150, 200];

const ZoomControls = ({ scale, panMode, onTogglePan, onZoomBy, onZoomTo, onReset, onFullscreen }) => {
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
    <div className="zoom-controls">
      <button
        className={`icon-btn ${panMode ? "active" : ""}`}
        onClick={onTogglePan}
        title="Pan tool (hold Space)"
      >
        <Hand size={17} />
      </button>
      <div className="zoom-controls__divider" />
      <button className="icon-btn" onClick={() => onZoomBy(1 / 1.2)} title="Zoom out">
        <Minus size={16} />
      </button>
      <div className="zoom-controls__pct" ref={ref}>
        <button className="zoom-controls__pct-btn" onClick={() => setOpen((v) => !v)}>
          {Math.round(scale * 100)}% <ChevronDown size={13} />
        </button>
        {open && (
          <div className="zoom-controls__menu">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => {
                  onZoomTo(p / 100);
                  setOpen(false);
                }}
              >
                {p}%
              </button>
            ))}
            <div className="zoom-controls__menu-sep" />
            <button
              onClick={() => {
                onReset();
                setOpen(false);
              }}
            >
              Reset to 100%
            </button>
          </div>
        )}
      </div>
      <button className="icon-btn" onClick={() => onZoomBy(1.2)} title="Zoom in">
        <Plus size={16} />
      </button>
      <div className="zoom-controls__divider" />
      <button className="icon-btn" onClick={onFullscreen} title="Fullscreen">
        <Maximize size={16} />
      </button>
    </div>
  );
};

export default ZoomControls;
