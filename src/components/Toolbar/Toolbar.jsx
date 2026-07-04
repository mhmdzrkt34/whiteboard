import { useRef } from "react";
import {
  MousePointer2,
  Pencil,
  Eraser,
  Square,
  Circle,
  Slash,
  ArrowUpRight,
  Type,
  StickyNote,
  Image as ImageIcon,
} from "lucide-react";
import { useBoardStore } from "../../store/useBoardStore";
import ColorPicker from "./ColorPicker";
import ThicknessPicker from "./ThicknessPicker";
import "./Toolbar.css";

const TOOLS = [
  { id: "select", label: "Select", icon: MousePointer2 },
  { id: "pen", label: "Pen", icon: Pencil },
  { id: "eraser", label: "Eraser", icon: Eraser },
  { id: "rectangle", label: "Rectangle", icon: Square },
  { id: "circle", label: "Circle", icon: Circle },
  { id: "line", label: "Line", icon: Slash },
  { id: "arrow", label: "Arrow", icon: ArrowUpRight },
  { id: "text", label: "Text", icon: Type },
  { id: "sticky", label: "Sticky Note", icon: StickyNote },
];

const Toolbar = () => {
  const tool = useBoardStore((s) => s.tool);
  const setTool = useBoardStore((s) => s.setTool);
  const color = useBoardStore((s) => s.color);
  const setColor = useBoardStore((s) => s.setColor);
  const thickness = useBoardStore((s) => s.thickness);
  const setThickness = useBoardStore((s) => s.setThickness);
  const fileInputRef = useRef(null);

  const handleImageClick = () => fileInputRef.current?.click();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      window.dispatchEvent(new CustomEvent("wb:add-image", { detail: reader.result }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <div className="toolbar">
      <div className="toolbar__group">
        {TOOLS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`toolbar__btn ${tool === id ? "active" : ""}`}
            onClick={() => setTool(id)}
            title={label}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}

        <button className="toolbar__btn" onClick={handleImageClick} title="Image">
          <ImageIcon size={18} />
          <span>Image</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
      </div>

      <div className="toolbar__divider" />

      <div className="toolbar__group toolbar__group--options">
        <div className="toolbar__option-row">
          <ColorPicker color={color} onChange={setColor} />
          <span className="toolbar__option-label">Color</span>
        </div>
        <div className="toolbar__option-row">
          <ThicknessPicker thickness={thickness} onChange={setThickness} />
        </div>
      </div>
    </div>
  );
};

export default Toolbar;
