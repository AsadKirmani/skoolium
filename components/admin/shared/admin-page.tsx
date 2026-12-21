"use client";

import React, { useEffect, useRef, useState } from "react";
import { PageHeader } from "./page-header";

export interface AdminPageProps {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  count?: number,
  /** Optional filter/search bar jo header ke saath sticky rahe */
  toolbar?: React.ReactNode;
  children: React.ReactNode;
  fullWidth?: boolean;
  bodyClassName?: string;
}

export function AdminPage({
  title,
  description,
  actions,
  count,
  toolbar,
  children,
  fullWidth = false,
  bodyClassName = "space-y-6",
}: AdminPageProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsScrolled(!entry.isIntersecting);
      },
      { threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const widthClass = fullWidth ? "w-full" : "mx-auto w-full max-w-7xl";

  return (
    <div className="min-h-full">
      {/* 1px sentinel to detect when content scrolls under the sticky header */}
      <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />

      {/* Sticky on desktop inside <main>; scrolls naturally on mobile */}
      <div
        className={`z-20 px-4 pt-4 pb-3 transition-colors sm:px-6 sm:pt-5 lg:sticky lg:top-0 lg:bg-background/95 lg:px-7 lg:pt-6 lg:backdrop-blur-sm ${
          isScrolled
            ? "lg:border-b lg:border-border/70 lg:shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
            : "lg:border-b lg:border-transparent"
        }`}
      >
        <div className={widthClass}>
          <PageHeader
            title={title}
            description={description}
            actions={actions}
            count={count}
          />
          {toolbar && <div className="mt-4">{toolbar}</div>}
        </div>
      </div>

      {/* Page Body */}
      <div className="px-4 pt-3 pb-6 sm:px-6 lg:px-7 lg:pb-8">
        <div className={`${widthClass} ${bodyClassName}`}>{children}</div>
      </div>
    </div>
  );
}
