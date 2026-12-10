"use client";

import { useEffect } from "react";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";

function AdminThemeHtmlSync() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("admin-theme");
    return () => {
      root.classList.remove("admin-theme");
    };
  }, []);

  return null;
}

function AdminToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      richColors={false}
      toastOptions={{
        classNames: {
          toast:
            "bg-surface-elevated text-foreground border border-border-strong shadow-lg rounded-lg text-xs font-medium",
          description: "text-muted-foreground text-xs",
          success:
            "!bg-success-subtle !text-success !border-success-border",
          error: "!bg-error-subtle !text-error !border-error-border",
          warning:
            "!bg-warning-subtle !text-warning !border-warning-border",
          info: "!bg-info-subtle !text-info !border-info-border",
        },
      }}
    />
  );
}

export function AdminThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="skoolium-admin-theme"
      disableTransitionOnChange
    >
      <AdminThemeHtmlSync />
      {children}
      <AdminToaster />
    </ThemeProvider>
  );
}