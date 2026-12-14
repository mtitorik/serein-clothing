"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FloatingBulkDock({
  selectedCount,
  onClear,
  children,
}: {
  selectedCount: number;
  onClear: () => void;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {selectedCount > 0 ? (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 w-max max-w-[calc(100vw-1rem)] -translate-x-1/2"
        >
          <div className="admin-glass flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-border px-3.5 py-2 shadow-xl sm:rounded-full sm:px-4">
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary-foreground">
              {selectedCount} selected
            </span>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2">{children}</div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="rounded-full"
              aria-label="Clear selection"
              onClick={onClear}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
