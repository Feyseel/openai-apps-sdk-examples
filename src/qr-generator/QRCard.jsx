import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Copy, Check } from "lucide-react";

export default function QRCard({ design, text, onDownload }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await window.navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Failed to copy - silently ignore
    }
  };

  const handleDownload = () => {
    onDownload(design);
  };

  return (
    <div
      className="min-w-[300px] select-none max-w-[300px] w-[80vw] sm:w-[300px] self-stretch flex flex-col bg-white dark:bg-black/90 rounded-2xl overflow-hidden shadow-[0px_2px_8px_rgba(0,0,0,0.08)] ring ring-black/5 dark:ring-white/10"
      role="article"
      aria-label={`QR Code style: ${design.name}`}
      tabIndex={0}
    >
      {/* Header */}
      <div className="p-4 border-b border-black/5 dark:border-white/10">
        <h3 className="text-lg font-semibold text-black dark:text-white">
          {design.name}
        </h3>
        <p className="text-xs text-black/60 dark:text-white/60 mt-0.5">
          {design.description}
        </p>
      </div>

      {/* QR Code Display */}
      <div className="flex-1 flex items-center justify-center p-8 bg-black/5 dark:bg-white/5">
        <div className="bg-white p-4 rounded-lg shadow-lg" data-qr-container={design.id}>
          <QRCodeSVG
            value={text}
            size={200}
            level={design.level}
            bgColor={design.bgColor}
            fgColor={design.fgColor}
            includeMargin={design.includeMargin}
            imageSettings={design.imageSettings}
            data-design={design.id}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 flex gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="flex-1 cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-black/10 dark:bg-white/10 text-black dark:text-white px-4 py-2 text-sm font-medium hover:bg-black/20 dark:hover:bg-white/20 active:opacity-100"
          aria-label="Copy text to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              Copy
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="flex-1 cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-black dark:bg-white text-white dark:text-black px-4 py-2 text-sm font-medium hover:opacity-90 active:opacity-100"
          aria-label={`Download ${design.name} QR code`}
        >
          <Download className="w-4 h-4" />
          Download
        </button>
      </div>
    </div>
  );
}
