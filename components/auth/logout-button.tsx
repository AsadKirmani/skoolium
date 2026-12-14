"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiLoader, FiLogOut } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LogoutButton({ className }: { className?: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    if (loading) return;
    setLoading(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      router.replace("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleLogout}
      disabled={loading}
      className={cn(
        "h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {loading ? (
        <FiLoader className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <FiLogOut className="h-3.5 w-3.5" />
      )}
      <span>{loading ? "Logging out..." : "Logout"}</span>
    </Button>
  );
}
