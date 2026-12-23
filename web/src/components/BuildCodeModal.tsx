import { Check, Copy, Download, Link2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface BuildCodeModalProps {
  open: boolean;
  currentCode: string;
  onCopyCode: () => void;
  onCopyLink: () => void;
  onImportCode: (input: string) => boolean;
  onClose: () => void;
}

export function BuildCodeModal({
  open,
  currentCode,
  onCopyCode,
  onCopyLink,
  onImportCode,
  onClose,
}: BuildCodeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [inputCode, setInputCode] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedState, setCopiedState] = useState<"code" | "link" | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setInputCode("");
      setErrorMsg(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const flashCopied = (kind: "code" | "link") => {
    setCopiedState(kind);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopiedState(null);
      timerRef.current = null;
    }, 1600);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onImportCode(inputCode);
    if (!ok) {
      setErrorMsg("Mã Build không hợp lệ. Vui lòng kiểm tra lại chuỗi kết thúc bằng AION2.");
      return;
    }
    setErrorMsg(null);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="retro-dialog"
      aria-labelledby="build-code-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="retro-window mx-auto flex max-w-xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-3.5 py-2 text-[#FAF3E0]">
          <h2
            id="build-code-modal-title"
            className="font-retro text-sm font-bold uppercase tracking-wider"
          >
            Mã Build (TFT Style)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ mã Build"
            className="flex h-5 w-5 items-center justify-center border border-[var(--retro-ink)] bg-[#E87A35] text-[#16132B] hover:bg-[#FAF3E0]"
          >
            <X className="h-3.5 w-3.5 stroke-[3]" />
          </button>
        </div>

        <div className="space-y-4 bg-[var(--retro-surface)] p-4">
          <div>
            <label className="font-retro mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--retro-text)]">
              Mã hiện tại
            </label>
            <div className="border-2 border-[var(--retro-ink)] bg-[var(--retro-input)] p-2.5 font-mono text-xs font-bold tracking-wider break-all text-[#38C6B8] select-all">
              {currentCode || "..."}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onCopyCode();
                  flashCopied("code");
                }}
                className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#E87A35] px-3 py-1.5 text-xs font-bold text-[#16132B]"
              >
                {copiedState === "code" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Đã sao chép mã
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Sao chép mã
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onCopyLink();
                  flashCopied("link");
                }}
                className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#23A39F] px-3 py-1.5 text-xs font-bold text-[#FAF3E0]"
              >
                {copiedState === "link" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Đã sao chép link
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    Sao chép Link
                  </>
                )}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t-2 border-[var(--retro-ink)]/40 pt-4"
          >
            <label
              htmlFor="import-build-code-input"
              className="font-retro mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--retro-text)]"
            >
              Nhập mã Build hoặc Link chia sẻ
            </label>
            <input
              id="import-build-code-input"
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Dán mã (VD: 010044012301230000AION2) hoặc link..."
              className="w-full border-2 border-[var(--retro-ink)] bg-[var(--retro-input)] px-3 py-2 font-mono text-xs font-medium text-[var(--retro-text)] placeholder:text-[var(--retro-text-muted)] focus:outline-2 focus:outline-[#38C6B8]"
            />
            {errorMsg && (
              <p className="mt-1.5 text-xs font-bold text-[#E87A35]">{errorMsg}</p>
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="retro-btn-sm bg-[var(--retro-surface-alt)] px-3.5 py-1.5 text-xs font-bold text-[var(--retro-text)]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!inputCode.trim()}
                className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#4D3D8A] px-4 py-1.5 text-xs font-bold uppercase text-[#FAF3E0] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                Áp dụng
              </button>
            </div>
          </form>
        </div>
      </div>
    </dialog>
  );
}
