"use client";

import { IconDownload, IconQrcode } from "@tabler/icons-react";
import { Link } from "next-view-transitions";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { toSvgFile } from "@/app/(landing)/qr-code-generator/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const subscribeNever = () => () => {};
const readOrigin = () => window.location.origin;
const readOriginOnServer = () => "https://ishortn.ink";

// `defaultOpen` comes from `?qr=1`, set when a page is created from a multi-link QR draft.
export function PageQrDialog({
  slug,
  defaultOpen = false,
}: {
  slug: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const origin = useSyncExternalStore(subscribeNever, readOrigin, readOriginOnServer);
  const url = `${origin}/p/${slug}`;

  useEffect(() => {
    if (!defaultOpen) return;
    // Drop `?qr=1` so a refresh doesn't reopen the dialog. history.replaceState (which the app
    // router follows) rather than router.replace, which would render the dynamic page again.
    const current = new URL(window.location.href);
    current.searchParams.delete("qr");
    window.history.replaceState(window.history.state, "", current);
  }, [defaultOpen]);

  function save(href: string, fileName: string) {
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName;
    a.click();
  }

  function downloadPng() {
    const canvas = ref.current?.querySelector("canvas");
    if (canvas) save(canvas.toDataURL("image/png"), `${slug}-qr.png`);
  }

  function downloadSvg() {
    const svg = svgRef.current?.querySelector("svg");
    if (!svg) return;
    const markup = toSvgFile(new XMLSerializer().serializeToString(svg));
    const href = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
    save(href, `${slug}-qr.svg`);
    URL.revokeObjectURL(href);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="rounded-md p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground"
          title="Page QR code"
          aria-label="Page QR code"
        >
          <IconQrcode size={18} />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Page QR code</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col items-center gap-4">
          <div ref={ref} className="rounded-lg bg-white p-4">
            <QRCodeCanvas value={url} size={200} level="M" includeMargin />
          </div>
          {/* Source for the SVG download; same value, level and quiet zone as the PNG */}
          <div ref={svgRef} hidden>
            <QRCodeSVG value={url} size={200} level="M" includeMargin />
          </div>
          <p className="break-all text-center text-[12px] text-muted-foreground">{url}</p>
          <div className="flex w-full flex-col gap-2 sm:w-auto">
            <Button onClick={downloadPng}>
              <IconDownload size={16} className="mr-1.5" /> Download PNG
            </Button>
            <Button variant="outline" onClick={downloadSvg}>
              <IconDownload size={16} className="mr-1.5" /> Download SVG
            </Button>
          </div>
          <p className="text-center text-[12px] text-neutral-500 dark:text-neutral-400">
            Need a logo, colours or scan counts?{" "}
            <Link
              href={`/dashboard/qrcodes/create?url=${encodeURIComponent(url)}`}
              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Make a styled QR code
            </Link>
          </p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
