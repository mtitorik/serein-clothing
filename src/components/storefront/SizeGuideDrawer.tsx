"use client";

import * as React from "react";
import { Ruler, X } from "lucide-react";

export function SizeGuideDrawer({
  open,
  onClose,
  productTitle,
  specs,
}: {
  open: boolean;
  onClose: () => void;
  productTitle: string;
  specs: Array<{ key: string; value: string }>;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-xs"
        onClick={onClose}
      />
      <aside className="serein-frosted relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--serein-border)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--serein-border)] px-6 py-4">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-[var(--serein-terracotta)]" />
            <h2 className="serein-display text-xl font-medium">
              Size Guide &amp; Fabric Care
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="rounded-full p-1.5 text-[var(--serein-muted)] hover:bg-[var(--serein-card)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[var(--serein-muted)] uppercase">
              Piece Specifications
            </p>
            <h3 className="serein-display mt-1 text-2xl font-medium">
              {productTitle}
            </h3>
          </div>

          {specs.length > 0 ? (
            <dl className="divide-y divide-[var(--serein-border)] rounded-2xl border border-[var(--serein-border)] bg-[var(--serein-surface)]">
              {specs.map((s) => (
                <div
                  key={`${s.key}-${s.value}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <dt className="font-medium text-[var(--serein-muted)]">
                    {s.key}
                  </dt>
                  <dd className="serein-tabular text-right font-medium text-[var(--serein-ink)]">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="rounded-xl border border-dashed border-[var(--serein-border)] p-4 text-xs text-[var(--serein-muted)]">
              No custom garment specifications added for this piece yet.
            </p>
          )}

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-[var(--serein-ink)] uppercase">
              Standard Atelier Sizing (Inches)
            </h4>
            <div className="mt-3 overflow-hidden rounded-xl border border-[var(--serein-border)] bg-[var(--serein-surface)]">
              <table className="serein-tabular w-full text-left text-xs">
                <thead className="bg-[var(--serein-card)] text-[var(--serein-muted)]">
                  <tr>
                    <th className="px-3 py-2 font-medium">Size</th>
                    <th className="px-3 py-2 font-medium">Bust</th>
                    <th className="px-3 py-2 font-medium">Waist</th>
                    <th className="px-3 py-2 font-medium">Hip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--serein-border)]">
                  <tr>
                    <td className="px-3 py-2 font-semibold">XS</td>
                    <td className="px-3 py-2">32–33</td>
                    <td className="px-3 py-2">25–26</td>
                    <td className="px-3 py-2">35–36</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-semibold">S</td>
                    <td className="px-3 py-2">34–35</td>
                    <td className="px-3 py-2">27–28</td>
                    <td className="px-3 py-2">37–38</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-semibold">M</td>
                    <td className="px-3 py-2">36–37</td>
                    <td className="px-3 py-2">29–30</td>
                    <td className="px-3 py-2">39–40</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-semibold">L</td>
                    <td className="px-3 py-2">38–40</td>
                    <td className="px-3 py-2">31–33</td>
                    <td className="px-3 py-2">41–43</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-semibold">XL</td>
                    <td className="px-3 py-2">41–43</td>
                    <td className="px-3 py-2">34–36</td>
                    <td className="px-3 py-2">44–46</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
