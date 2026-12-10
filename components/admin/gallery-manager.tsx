"use client";

import { useEffect, useState } from "react";
import { FiPlus, FiTrash2, FiEye, FiEyeOff } from "react-icons/fi";
import { Button } from "@/components/ui/custom-button";
import { Input, Select, DateInput } from "@/components/ui/form-controls";
import { Modal, Menu } from "@/components/ui/overlays";
import { FileUploadInput } from "../ui/file-upload-input";

interface GalleryItem {
  id: string;
  title: string;
  category: string;
  eventDate: string | null;
  imageUrl: string;
  isPublished: boolean;
}

const CATEGORY_OPTIONS = [
  { label: "Events", value: "Events" },
  { label: "Campus", value: "Campus" },
  { label: "Sports", value: "Sports" },
  { label: "Activities", value: "Activities" },
];

export default function GalleryManager() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<GalleryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    category: "Events",
    eventDate: "",
    imageUrl: "",
  });

  async function loadGallery() {
    const res = await fetch("/api/admin/gallery");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/gallery")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load items");
        return data;
      })
      .then((data) => {
        if (active) setItems(data.items ?? []);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load items");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const res = await fetch("/api/admin/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setSaving(false);
    if (res.ok) {
      setForm({ title: "", category: "Events", eventDate: "", imageUrl: "" });
      setAddModalOpen(false);
      loadGallery();
    }
  }
  async function handleTogglePublish(item: GalleryItem) {
    const res = await fetch("/api/admin/gallery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isPublished: !item.isPublished }),
    });

    if (res.ok) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, isPublished: !item.isPublished } : x,
        ),
      );
    }
  }
  async function handleDelete(id: string) {
    if (!confirm("Remove this photo from gallery?")) return;

    const res = await fetch("/api/admin/gallery", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}
      <div className="flex justify-end">
        <Button
          onClick={() => setAddModalOpen(true)}
          leftIcon={<FiPlus className="w-4 h-4" />}
        >
          Add Photo
        </Button>
      </div>
      {loading ? (
        <p>Loading items...</p>
      ) : items.length === 0 ? (
        <div
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="bg-white border border-slate-200 p-8 text-center text-sm text-slate-400"
        >
          No gallery photos added yet. Click &ldquo;Add Photo&rdquo; to upload
          one.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              style={{ borderRadius: "var(--radius, 0.375rem)" }}
              className="bg-white border border-slate-200 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div
                  onClick={() => setPreviewItem(item)}
                  className="aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <span>{item.category}</span>
                    {item.eventDate && <span>{item.eventDate}</span>}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1 line-clamp-1">
                    {item.title}
                  </p>
                </div>
              </div>

              <div className="px-3 pb-3 flex items-center justify-between">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                    item.isPublished
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {item.isPublished ? "Published" : "Draft"}
                </span>

                <Menu
                  items={[
                    {
                      label: "Preview Full Photo",
                      icon: <FiEye />,
                      onClick: () => setPreviewItem(item),
                    },
                    {
                      label: item.isPublished ? "Unpublish (Draft)" : "Publish",
                      icon: item.isPublished ? <FiEyeOff /> : <FiEye />,
                      onClick: () => handleTogglePublish(item),
                    },
                    {
                      label: "Delete Photo",
                      icon: <FiTrash2 />,
                      danger: true,
                      onClick: () => handleDelete(item.id),
                    },
                  ]}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Photo Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Gallery Photo"
        description="Publish a campus or event image to the public school gallery."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAddModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              form="add-gallery-form"
              loading={saving}
            >
              Save Photo
            </Button>
          </>
        }
      >
        <form
          id="add-gallery-form"
          onSubmit={handleCreate}
          className="space-y-4"
        >
          <Input
            required
            label="Photo Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Annual Sports Day 2026"
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={CATEGORY_OPTIONS}
            />
            <DateInput
              label="Event Date"
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
            />
          </div>

          <Input
            required
            label="Image URL or /images/... Path"
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            placeholder="https://... or /images/sports-day.jpg"
          />
        <FileUploadInput
          label="Gallery Photo"
          purpose="gallery"
          required
          value={form.imageUrl}
          onChange={(url) =>
            setForm((prev) => ({ ...prev, imageUrl: url }))
          }
        />
        </form>
      </Modal>

      {/* Lightbox Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title ?? "Photo Preview"}
        description={
          previewItem
            ? `${previewItem.category}${previewItem.eventDate ? ` • ${previewItem.eventDate}` : ""}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {previewItem && (
          <div className="rounded-lg overflow-hidden bg-slate-100">
            <img
              src={previewItem.imageUrl}
              alt={previewItem.title}
              className="w-full max-h-[65vh] object-contain mx-auto"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
