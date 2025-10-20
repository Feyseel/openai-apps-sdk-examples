import React from "react";
import { createRoot } from "react-dom/client";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, QrCode } from "lucide-react";
import { useWidgetProps } from "../use-widget-props";
import QRCard from "./QRCard";

// Predefined QR code designs with various customization options
const QR_DESIGNS = [
  {
    id: "classic",
    name: "Classic",
    description: "Standard black and white QR code",
    level: "M",
    bgColor: "#FFFFFF",
    fgColor: "#000000",
    includeMargin: true,
    imageSettings: undefined,
  },
  {
    id: "high-contrast",
    name: "High Contrast",
    description: "Maximum error correction (H level)",
    level: "H",
    bgColor: "#FFFFFF",
    fgColor: "#000000",
    includeMargin: true,
    imageSettings: undefined,
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean design without margin",
    level: "M",
    bgColor: "#FFFFFF",
    fgColor: "#000000",
    includeMargin: false,
    imageSettings: undefined,
  },
  {
    id: "inverted",
    name: "Inverted",
    description: "White on black design",
    level: "M",
    bgColor: "#000000",
    fgColor: "#FFFFFF",
    includeMargin: true,
    imageSettings: undefined,
  },
  {
    id: "grayscale",
    name: "Grayscale",
    description: "Soft gray on white",
    level: "M",
    bgColor: "#F5F5F5",
    fgColor: "#333333",
    includeMargin: true,
    imageSettings: undefined,
  },
  {
    id: "professional",
    name: "Professional",
    description: "Business-ready dark gray",
    level: "H",
    bgColor: "#FFFFFF",
    fgColor: "#1A1A1A",
    includeMargin: true,
    imageSettings: undefined,
  },
  {
    id: "light",
    name: "Light",
    description: "Subtle gray for light backgrounds",
    level: "M",
    bgColor: "#FAFAFA",
    fgColor: "#4A4A4A",
    includeMargin: true,
    imageSettings: undefined,
  },
  {
    id: "compact",
    name: "Compact",
    description: "No margin, high error correction",
    level: "H",
    bgColor: "#FFFFFF",
    fgColor: "#000000",
    includeMargin: false,
    imageSettings: undefined,
  },
];

function App() {
  const props = useWidgetProps({
    text: "",
    selectedDesign: "classic",
  });

  // Validate and extract props
  const text = props?.text || "https://openai.com";

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "center",
    loop: false,
    containScroll: "trimSnaps",
    slidesToScroll: 1,
    dragFree: false,
  });

  const [canPrev, setCanPrev] = React.useState(false);
  const [canNext, setCanNext] = React.useState(false);

  React.useEffect(() => {
    if (!emblaApi) return;

    let isMounted = true;

    const updateButtons = () => {
      if (!isMounted) return;
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };

    updateButtons();
    emblaApi.on("select", updateButtons);
    emblaApi.on("reInit", updateButtons);

    return () => {
      isMounted = false;
      emblaApi.off("select", updateButtons);
      emblaApi.off("reInit", updateButtons);
    };
  }, [emblaApi]);

  const handleDownload = (design) => {
    // Get the SVG element
    const svg = document.querySelector(`svg[data-design="${design.id}"]`);
    if (!svg) {
      return;
    }

    // Create a canvas to convert SVG to PNG
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const svgData = new window.XMLSerializer().serializeToString(svg);
    const img = new window.Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      // Convert to blob and download
      canvas.toBlob((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `qrcode-${design.id}.png`;
        a.click();
        window.URL.revokeObjectURL(url);
      });
    };

    img.src = "data:image/svg+xml;base64," + window.btoa(svgData);
  };

  return (
    <div className="antialiased relative w-full text-black dark:text-white py-5 bg-white dark:bg-black">
      {/* Header */}
      <div className="px-6 mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-black/10 dark:bg-white/10 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">QR Code Generator</h2>
            <p className="text-sm text-black/60 dark:text-white/60 mt-0.5">
              {QR_DESIGNS.length} design styles available
            </p>
          </div>
        </div>
      </div>

      {/* Text Display */}
      <div className="px-6 mb-4">
        <div className="bg-black/5 dark:bg-white/5 rounded-lg p-3 border border-black/10 dark:border-white/10">
          <p className="text-xs text-black/60 dark:text-white/60 mb-1">
            Encoding:
          </p>
          <p className="text-sm font-mono break-all">{text}</p>
        </div>
      </div>

      {/* Carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-4 max-sm:mx-5 items-stretch">
          {QR_DESIGNS.map((design) => (
            <div key={design.id} data-design={design.id}>
              <QRCard design={design} text={text} onDownload={handleDownload} />
            </div>
          ))}
        </div>
      </div>

      {/* Edge gradients */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 h-full w-20 bg-gradient-to-r from-white dark:from-black to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-0 h-full w-20 bg-gradient-to-l from-white dark:from-black to-transparent"
      />

      {/* Navigation buttons */}
      {canPrev && (
        <button
          aria-label="Previous QR design"
          className="absolute left-2 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center h-8 w-8 rounded-full bg-white dark:bg-black text-black dark:text-white shadow-lg ring ring-black/5 dark:ring-white/10 hover:opacity-90"
          onClick={() => emblaApi && emblaApi.scrollPrev()}
          type="button"
        >
          <ArrowLeft
            strokeWidth={1.5}
            className="h-4.5 w-4.5"
            aria-hidden="true"
          />
        </button>
      )}
      {canNext && (
        <button
          aria-label="Next QR design"
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center h-8 w-8 rounded-full bg-white dark:bg-black text-black dark:text-white shadow-lg ring ring-black/5 dark:ring-white/10 hover:opacity-90"
          onClick={() => emblaApi && emblaApi.scrollNext()}
          type="button"
        >
          <ArrowRight
            strokeWidth={1.5}
            className="h-4.5 w-4.5"
            aria-hidden="true"
          />
        </button>
      )}
    </div>
  );
}

const rootElement = document.getElementById("qr-generator-root");
if (rootElement) {
  createRoot(rootElement).render(<App />);
}
