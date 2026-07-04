import { useEffect, useRef, useState } from "react";
import {
  PenSquare,
  ChevronDown,
  CheckCircle2,
  Loader2,
  Undo2,
  Redo2,
  HelpCircle,
  Share2,
  Download,
  Plus,
  MoreVertical,
  FileUp,
  FileDown,
  Info,
  ScanEye,
} from "lucide-react";
import { useBoardStore, getCurrentPage } from "../../store/useBoardStore";
import { stageRef } from "../../store/stageRef";
import ShareModal from "./ShareModal";
import HelpModal from "./HelpModal";
import "./TopBar.css";

const TopBar = () => {
  const boardName = useBoardStore((s) => s.boardName);
  const setBoardName = useBoardStore((s) => s.setBoardName);
  const saveStatus = useBoardStore((s) => s.saveStatus);
  const past = useBoardStore((s) => s.past);
  const future = useBoardStore((s) => s.future);
  const undo = useBoardStore((s) => s.undo);
  const redo = useBoardStore((s) => s.redo);
  const newBoard = useBoardStore((s) => s.newBoard);
  const pages = useBoardStore((s) => s.pages);
  const currentPageId = useBoardStore((s) => s.currentPageId);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(boardName);
  const [nameMenuOpen, setNameMenuOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const menuRef = useRef(null);
  const nameRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (nameRef.current && !nameRef.current.contains(e.target)) setNameMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const commitName = () => {
    const trimmed = nameDraft.trim();
    setBoardName(trimmed || "Untitled Board");
    setEditingName(false);
  };

  const handleNewBoard = () => {
    setMenuOpen(false);
    if (window.confirm("Start a new board? This clears everything currently saved locally.")) {
      newBoard();
    }
  };

  const handleExportPng = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const dataUrl = stage.toDataURL({ pixelRatio: 2 });
    const page = getCurrentPage(useBoardStore.getState());
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${boardName.replace(/\s+/g, "-").toLowerCase()}-${page.name
      .replace(/\s+/g, "-")
      .toLowerCase()}.png`;
    a.click();
  };

  return (
    <div className="topbar">
      <div className="topbar__left">
        <div className="topbar__logo">
          <PenSquare size={20} />
          <span>Whiteboard</span>
        </div>

        <div className="topbar__divider" />

        <div className="topbar__boardname" ref={nameRef}>
          {editingName ? (
            <input
              autoFocus
              className="topbar__boardname-input"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitName();
                if (e.key === "Escape") {
                  setNameDraft(boardName);
                  setEditingName(false);
                }
              }}
            />
          ) : (
            <button
              className="topbar__boardname-btn"
              onClick={() => setNameMenuOpen((v) => !v)}
            >
              <span>{boardName}</span>
              <ChevronDown size={15} />
            </button>
          )}

          {nameMenuOpen && !editingName && (
            <div className="topbar__dropdown">
              <button
                onClick={() => {
                  setNameMenuOpen(false);
                  setNameDraft(boardName);
                  setEditingName(true);
                }}
              >
                Rename board
              </button>
              <div className="topbar__dropdown-label">Pages ({pages.length})</div>
              {pages.map((p) => (
                <div
                  key={p.id}
                  className="topbar__dropdown-page"
                  style={{ fontWeight: p.id === currentPageId ? 600 : 400 }}
                >
                  {p.name}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="topbar__savestatus">
          {saveStatus === "saving" ? (
            <Loader2 size={15} className="spin" />
          ) : (
            <CheckCircle2 size={15} color="var(--success)" />
          )}
          <span>{saveStatus === "saving" ? "Saving…" : "All changes saved locally"}</span>
        </div>
      </div>

      <div className="topbar__right">
        <button className="icon-btn" disabled={!past.length} onClick={undo} title="Undo (Ctrl+Z)">
          <Undo2 size={17} />
        </button>
        <button
          className="icon-btn"
          disabled={!future.length}
          onClick={redo}
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 size={17} />
        </button>

        <div className="topbar__divider" />

        <button className="icon-btn" onClick={() => setHelpOpen(true)} title="Help">
          <HelpCircle size={17} />
        </button>
        <button className="btn btn--ghost" onClick={() => setShareOpen(true)}>
          <Share2 size={15} /> Share
        </button>
        <button className="btn btn--ghost" onClick={handleExportPng}>
          <Download size={15} /> Export
        </button>
        <button className="btn btn--primary" onClick={handleNewBoard}>
          <Plus size={15} /> New Board
        </button>

        <div className="topbar__menu" ref={menuRef}>
          <button className="icon-btn" onClick={() => setMenuOpen((v) => !v)} title="More">
            <MoreVertical size={17} />
          </button>
          {menuOpen && (
            <div className="topbar__dropdown topbar__dropdown--right">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setShareOpen(true);
                }}
              >
                <FileDown size={15} /> Export board JSON
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setShareOpen(true);
                }}
              >
                <FileUp size={15} /> Import board JSON
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  window.dispatchEvent(new CustomEvent("wb:reset-view"));
                }}
              >
                <ScanEye size={15} /> Reset zoom to 100%
              </button>
              <div className="topbar__dropdown-sep" />
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setHelpOpen(true);
                }}
              >
                <Info size={15} /> About Whiteboard
              </button>
            </div>
          )}
        </div>
      </div>

      {shareOpen && <ShareModal onClose={() => setShareOpen(false)} />}
      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
    </div>
  );
};

export default TopBar;
