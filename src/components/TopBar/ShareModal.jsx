import { useRef, useState } from "react";
import { Download, Upload, Copy, Check } from "lucide-react";
import Modal from "../common/Modal";
import { useBoardStore } from "../../store/useBoardStore";

const ShareModal = ({ onClose }) => {
  const boardName = useBoardStore((s) => s.boardName);
  const pages = useBoardStore((s) => s.pages);
  const importData = useBoardStore((s) => s.importData);
  const fileInputRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const exportPayload = () => JSON.stringify({ boardName, pages }, null, 2);

  const handleDownload = () => {
    const blob = new Blob([exportPayload()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${boardName.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportPayload());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Couldn't copy — your browser blocked clipboard access.");
    }
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        importData(data);
        onClose();
      } catch {
        setError("That file doesn't look like a valid whiteboard export.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <Modal title="Share board" onClose={onClose}>
      <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>
        This board only lives in your browser's local storage — there's no server, so a live
        share link isn't possible. Instead, export it as a file (or copy it) and send it to
        someone, who can import it into their own copy of this app.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <button className="modal-action" onClick={handleDownload}>
          <Download size={16} /> Download board as JSON
        </button>
        <button className="modal-action" onClick={handleCopy}>
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied!" : "Copy board JSON to clipboard"}
        </button>
        <button className="modal-action" onClick={handleImportClick}>
          <Upload size={16} /> Import a board JSON file
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
      </div>

      {error && <p style={{ color: "var(--danger)", marginTop: 12 }}>{error}</p>}

      <p style={{ color: "var(--text-faint)", marginTop: 16, fontSize: 12 }}>
        Importing will replace everything on this device with the file's contents.
      </p>
    </Modal>
  );
};

export default ShareModal;
