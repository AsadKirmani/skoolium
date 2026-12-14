"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { formatDateInputIst } from "@/lib/date-utils";
import type {
  CreateLeadInput,
  CrmUser,
  Lead,
  PatchLeadInput,
  QuickFilter,
  StaffMember,
  Stage,
} from "./types";

export function useCrmLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [currentUser, setCurrentUser] = useState<CrmUser | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [timelineKey, setTimelineKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [patchingId, setPatchingId] = useState<string | null>(null);

  const requestSeqRef = useRef(0);
  const isInitialMountRef = useRef(true);

  const buildUrl = useCallback(
    (cursor?: string | null) => {
      const params = new URLSearchParams();
      if (cursor) params.set("cursor", cursor);
      if (stageFilter !== "all") params.set("stageId", stageFilter);
      const trimmedQ = search.trim();
      if (trimmedQ) params.set("q", trimmedQ);

      const qs = params.toString();
      return qs ? `/api/admin/enquiries?${qs}` : "/api/admin/enquiries";
    },
    [search, stageFilter],
  );

  const applyPayload = useCallback(
    (data: Record<string, unknown>, append = false) => {
      const incomingLeads = (data.leads as Lead[]) ?? [];
      if (append) {
        setLeads((prev) => {
          const seen = new Set(prev.map((l) => l.id));
          const uniqueIncoming = incomingLeads.filter((l) => !seen.has(l.id));
          return [...prev, ...uniqueIncoming];
        });
      } else {
        setLeads(incomingLeads);
      }

      setNextCursor((data.nextCursor as string | null) ?? null);
      setHasMore(Boolean(data.hasMore));

      if (!append) {
        const rawStages = (data.stages as Stage[]) ?? [];
        setStages([...rawStages].sort((a, b) => a.position - b.position));
        setStaff((data.staff as StaffMember[]) ?? []);
        setCurrentUser((data.currentUser as CrmUser) ?? null);
      }
    },
    [],
  );

  const refreshLeads = useCallback(
    async (signal?: AbortSignal) => {
      const seq = ++requestSeqRef.current;
      try {
        const res = await fetch(buildUrl(), {
          credentials: "same-origin",
          signal,
        });
        const data = await res.json().catch(() => null);
        if (seq !== requestSeqRef.current) return;
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load CRM data");
        }
        applyPayload(data ?? {}, false);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        if (seq !== requestSeqRef.current) return;
        toast.error(
          err instanceof Error ? err.message : "Failed to load CRM data",
        );
      } finally {
        if (!signal?.aborted && seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [applyPayload, buildUrl],
  );

  useEffect(() => {
    const controller = new AbortController();
    const delayMs = isInitialMountRef.current ? 0 : 250;
    isInitialMountRef.current = false;

    const timer = window.setTimeout(() => {
      void refreshLeads(controller.signal);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [refreshLeads]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loading || loadingMore) return;

    const seq = ++requestSeqRef.current;
    setLoadingMore(true);
    try {
      const res = await fetch(buildUrl(nextCursor), {
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (seq !== requestSeqRef.current) return;
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load more enquiries");
      }
      applyPayload(data ?? {}, true);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      toast.error(
        err instanceof Error ? err.message : "Failed to load more enquiries",
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setLoadingMore(false);
      }
    }
  }, [applyPayload, buildUrl, loading, loadingMore, nextCursor]);

  const createLead = useCallback(
    async (
      input: CreateLeadInput,
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch("/api/admin/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(input),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          const message = data?.error || "Failed to create enquiry";
          toast.error(message);
          return { ok: false, error: message };
        }
        toast.success("Enquiry added");
        await refreshLeads();
        return { ok: true };
      } catch {
        const message = "Network error while creating enquiry";
        toast.error(message);
        return { ok: false, error: message };
      }
    },
    [refreshLeads],
  );

  const patchLead = useCallback(
    async (leadId: string, payload: PatchLeadInput): Promise<void> => {
      setPatchingId(leadId);
      try {
        const res = await fetch("/api/admin/enquiries", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ id: leadId, ...payload }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          toast.error(data?.error || "Failed to update enquiry");
          return;
        }
        setTimelineKey((k) => k + 1);
        toast.success("Enquiry updated");
        await refreshLeads();
      } catch {
        toast.error("Network error while updating enquiry");
      } finally {
        setPatchingId(null);
      }
    },
    [refreshLeads],
  );

  const todayStr = formatDateInputIst(new Date());

  const counts = useMemo(() => {
    let mine = 0;
    let dueToday = 0;
    let overdue = 0;

    for (const l of leads) {
      if (currentUser && l.assignedTo === currentUser.id) mine++;
      const fDate = formatDateInputIst(l.nextFollowUpAt);
      if (fDate) {
        if (fDate === todayStr) dueToday++;
        else if (fDate < todayStr) overdue++;
      }
    }
    return { all: leads.length, mine, dueToday, overdue };
  }, [leads, currentUser, todayStr]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== "all" && lead.stageId !== stageFilter) return false;

      if (quickFilter === "mine") {
        if (!currentUser || lead.assignedTo !== currentUser.id) return false;
      } else if (quickFilter === "due_today") {
        if (formatDateInputIst(lead.nextFollowUpAt) !== todayStr) return false;
      } else if (quickFilter === "overdue") {
        const fDate = formatDateInputIst(lead.nextFollowUpAt);
        if (!fDate || fDate >= todayStr) return false;
      }

      if (!q) return true;
      return (
        lead.studentName.toLowerCase().includes(q) ||
        lead.parentName.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.classApplyingFor.toLowerCase().includes(q)
      );
    });
  }, [leads, search, stageFilter, quickFilter, currentUser, todayStr]);

  return {
    leads,
    filteredLeads,
    stages,
    staff,
    currentUser,
    counts,
    search,
    setSearch,
    stageFilter,
    setStageFilter,
    quickFilter,
    setQuickFilter,
    timelineKey,
    hasMore,
    loading,
    loadingMore,
    patchingId,
    loadMore,
    createLead,
    patchLead,
  };
}