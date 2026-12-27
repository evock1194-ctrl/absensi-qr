"use client";

import { QRCodeSVG } from "qrcode.react";

export function QrImage({ value, size = 240 }: { value: string; size?: number }) {
  return (
    <div className="inline-block rounded-2xl bg-white p-3">
      <QRCodeSVG value={value} size={size} level="M" marginSize={1} />
    </div>
  );
}
