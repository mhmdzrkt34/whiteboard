import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const OPTIONS = [1, 2, 4, 6, 8];

const ThicknessPicker = ({ thickness, onChange }) => {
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
    <div className="thickness-picker" ref={ref}>
      <button className="thickness-picker__btn" onClick={() => setOpen((v) => !v)}>
        <span>{thickness}px</span>
        <ChevronDown size={13} />
      </button>
      {open && (
        <div className="thickness-picker__popover">
          {OPTIONS.map((t) => (
            <button
              key={t}
              className="thickness-picker__option"
              onClick={() => {
                onChange(t);
                setOpen(false);
              }}
            >
              <span className="thickness-picker__preview" style={{ height: t }} />
              <span>{t}px</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ThicknessPicker;
