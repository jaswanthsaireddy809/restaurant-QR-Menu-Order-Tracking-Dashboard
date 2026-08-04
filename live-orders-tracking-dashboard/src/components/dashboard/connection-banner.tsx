"use client";

import { WifiOff, RefreshCw } from "lucide-react";

interface ConnectionBannerProps {
  message: string | null;
}

export function ConnectionBanner({ message }: ConnectionBannerProps) {
  if (!message) return null;

  return (
    <div className="animate-slide-down">
      <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-charcoal-lighter/80 backdrop-blur-sm border-b border-cream/5">
        <WifiOff className="w-4 h-4 text-chili shrink-0" />
        <span className="text-sm text-cream-muted">{message}</span>
        <RefreshCw className="w-3.5 h-3.5 text-cream-muted animate-spin shrink-0" />
      </div>
    </div>
  );
}