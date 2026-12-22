"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminPage, ConfirmDialog } from "@/components/admin/shared";
import { DisclosureDocDialog } from "./disclosure-doc-dialog";
import { DisclosureDocsTable } from "./disclosure-docs-table";
import { DisclosureInfoSheet } from "./disclosure-info-sheet";
import { DisclosureOverview } from "./disclosure-overview";
import { useDisclosure } from "./use-disclosure";
import type {
  DisclosureDoc,
  DisclosureDocFormValues,
  DisclosureInfoState,
  DisclosureSection,
} from "./types";

interface DisclosureWorkspaceProps {
  initialInfo: DisclosureInfoState;
  initialDocs: DisclosureDoc[];
}

export function DisclosureWorkspace({
  initialInfo,
  initialDocs,
}: DisclosureWorkspaceProps) {
  const {
    info,
    docs,
    savingInfo,
    savingDoc,
    deletingDocId,
    saveInfo,
    addDoc,
    updateDoc,
    deleteDoc,
  } = useDisclosure(initialInfo, initialDocs);

  const [activeTab, setActiveTab] = useState("details");
  const [editingSection, setEditingSection] =
    useState<DisclosureSection | null>(null);
  const [docDialogOpen, setDocDialogOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DisclosureDoc | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DisclosureDoc | null>(null);

  function openAddDoc() {
    setEditingDoc(null);
    setDocDialogOpen(true);
  }

  function openEditDoc(doc: DisclosureDoc) {
    setEditingDoc(doc);
    setDocDialogOpen(true);
  }

  async function handleSaveDoc(
    values: DisclosureDocFormValues,
    editingId?: string,
  ): Promise<boolean> {
    if (editingId) {
      return updateDoc(editingId, values);
    }
    return addDoc(values);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteDoc(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <AdminPage
      title="Mandatory Disclosure"
      description="Statutory school details, staff strength, infrastructure specs, and official PDF documents."
      actions={
        activeTab === "documents" ? (
          <Button onClick={openAddDoc}>Add Document</Button>
        ) : undefined
      }
    >
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(String(val))}
        className="space-y-5"
      >
        <div className="border-b border-border">
          <TabsList variant="line" className="h-9 gap-4">
            <TabsTrigger value="details" className="px-1 text-xs font-semibold">
              Statutory Details (A, D &amp; E)
            </TabsTrigger>
            <TabsTrigger
              value="documents"
              className="px-1 text-xs font-semibold"
            >
              Documents (B) · {docs.length}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="details">
          <DisclosureOverview
            info={info}
            onEditSection={(section) => setEditingSection(section)}
          />
        </TabsContent>

        <TabsContent value="documents">
          <DisclosureDocsTable
            docs={docs}
            onAddRequest={openAddDoc}
            onEdit={openEditDoc}
            onDeleteRequest={setDeleteTarget}
          />
        </TabsContent>
      </Tabs>

      <DisclosureInfoSheet
        section={editingSection}
        onOpenChange={(open) => {
          if (!open) setEditingSection(null);
        }}
        info={info}
        saving={savingInfo}
        onSave={saveInfo}
      />

      <DisclosureDocDialog
        open={docDialogOpen}
        onOpenChange={(next) => {
          setDocDialogOpen(next);
          if (!next) setEditingDoc(null);
        }}
        editing={editingDoc}
        saving={savingDoc}
        onSubmit={handleSaveDoc}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Document"
        description={`Remove "${deleteTarget?.title ?? ""}" (${deleteTarget?.code ?? ""}) from Mandatory Disclosure?`}
        confirmLabel="Delete"
        loading={Boolean(deletingDocId)}
        onConfirm={confirmDelete}
      />
    </AdminPage>
  );
}
