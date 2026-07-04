import { useState } from "react";
import { Plus, Trash2, HardDrive } from "lucide-react";
import { useBoardStore } from "../../store/useBoardStore";
import { formatBytes } from "../../utils/storage";
import "./Sidebar.css";

const Sidebar = () => {
  const pages = useBoardStore((s) => s.pages);
  const currentPageId = useBoardStore((s) => s.currentPageId);
  const switchPage = useBoardStore((s) => s.switchPage);
  const addPage = useBoardStore((s) => s.addPage);
  const deletePage = useBoardStore((s) => s.deletePage);
  const renamePage = useBoardStore((s) => s.renamePage);

  const background = useBoardStore((s) => s.background);
  const showGrid = useBoardStore((s) => s.showGrid);
  const snapToGrid = useBoardStore((s) => s.snapToGrid);
  const toggleBackground = useBoardStore((s) => s.toggleBackground);
  const toggleGrid = useBoardStore((s) => s.toggleGrid);
  const toggleSnap = useBoardStore((s) => s.toggleSnap);
  const clearBoard = useBoardStore((s) => s.clearBoard);
  const storageBytes = useBoardStore((s) => s.storageBytes);

  const [renamingId, setRenamingId] = useState(null);
  const [draft, setDraft] = useState("");

  const startRename = (p) => {
    setRenamingId(p.id);
    setDraft(p.name);
  };

  const commitRename = () => {
    if (renamingId) renamePage(renamingId, draft.trim() || "Untitled Page");
    setRenamingId(null);
  };

  const handleClearBoard = () => {
    if (window.confirm("Clear this page? All shapes and drawings on it will be removed.")) {
      clearBoard();
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar__section">
        <div className="sidebar__section-title">Pages</div>
        <div className="sidebar__pages">
          {pages.map((p, i) => (
            <div
              key={p.id}
              className={`sidebar__page ${p.id === currentPageId ? "active" : ""}`}
              onClick={() => switchPage(p.id)}
            >
              <span className="sidebar__page-num">{i + 1}</span>
              {renamingId === p.id ? (
                <input
                  autoFocus
                  className="sidebar__page-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => e.key === "Enter" && commitRename()}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="sidebar__page-name" onDoubleClick={() => startRename(p)}>
                  {p.name}
                </span>
              )}
              {pages.length > 1 && (
                <button
                  className="sidebar__page-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm(`Delete "${p.name}"?`)) deletePage(p.id);
                  }}
                  title="Delete page"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
          <button className="sidebar__add-page" onClick={addPage}>
            <Plus size={15} /> Add Page
          </button>
        </div>
      </div>

      <div className="sidebar__section">
        <div className="sidebar__section-title">Board Options</div>
        <div className="sidebar__options">
          <label className="sidebar__toggle-row">
            <span>Background</span>
            <span className={`switch ${background ? "on" : ""}`} onClick={toggleBackground}>
              <span className="switch__knob" />
            </span>
          </label>
          <label className="sidebar__toggle-row">
            <span>Grid</span>
            <span className={`switch ${showGrid ? "on" : ""}`} onClick={toggleGrid}>
              <span className="switch__knob" />
            </span>
          </label>
          <label className="sidebar__toggle-row">
            <span>Snap to Grid</span>
            <span className={`switch ${snapToGrid ? "on" : ""}`} onClick={toggleSnap}>
              <span className="switch__knob" />
            </span>
          </label>
          <button className="sidebar__danger-row" onClick={handleClearBoard}>
            <Trash2 size={15} /> Clear Board
          </button>
        </div>
      </div>

      <div className="sidebar__section sidebar__storage">
        <div className="sidebar__section-title">Storage</div>
        <div className="sidebar__storage-body">
          <HardDrive size={16} />
          <p>All boards are saved locally in your browser.</p>
        </div>
        <div className="sidebar__storage-used">Used: {formatBytes(storageBytes)}</div>
      </div>
    </div>
  );
};

export default Sidebar;
