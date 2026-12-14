"use client";

import * as React from "react";

export function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className="min-w-0">{children}</div>;
}
