"use client";

import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  FormField,
  FormSkeleton,
  MediaUpload,
  PageHeader,
} from "@/components/admin/shared";
import { useAbout } from "./use-about";

export function AboutManager() {
  const { form, setForm, loading, saving, saveAbout } = useAbout();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await saveAbout();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="About Us"
        description="Manage institution history, vision & mission, and the Principal or Director's message."
        actions={
          <Button
            type="submit"
            form="about-cms-form"
            disabled={loading || saving}
          >
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        }
      />

      {loading ? (
        <div className="max-w-4xl space-y-6">
          <FormSkeleton fields={4} />
          <FormSkeleton fields={4} />
        </div>
      ) : (
        <form
          id="about-cms-form"
          onSubmit={handleSubmit}
          className="max-w-4xl space-y-6"
        >
          <Card className="border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Institution Overview
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Appears on the public About page to introduce your school&apos;s
                story and ethos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <FormField label="About / History" htmlFor="about-history">
                <Textarea
                  id="about-history"
                  rows={4}
                  value={form.history}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, history: e.target.value }))
                  }
                  placeholder="Write about the institution's founding year, heritage, and core values..."
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Our Vision" htmlFor="about-vision">
                  <Textarea
                    id="about-vision"
                    rows={3}
                    value={form.vision}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, vision: e.target.value }))
                    }
                    placeholder="Institution vision statement..."
                  />
                </FormField>

                <FormField label="Our Mission" htmlFor="about-mission">
                  <Textarea
                    id="about-mission"
                    rows={3}
                    value={form.mission}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, mission: e.target.value }))
                    }
                    placeholder="Institution mission statement..."
                  />
                </FormField>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Principal / Director&apos;s Message
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Highlight leadership credentials, portrait photo, and welcome
                note.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Name" htmlFor="principal-name">
                  <Input
                    id="principal-name"
                    value={form.principalName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        principalName: e.target.value,
                      }))
                    }
                    placeholder="e.g. Dr. Rajesh Sharma"
                  />
                </FormField>

                <FormField
                  label="Title / Designation"
                  htmlFor="principal-title"
                >
                  <Input
                    id="principal-title"
                    value={form.principalTitle}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        principalTitle: e.target.value,
                      }))
                    }
                    placeholder="Principal / Director"
                  />
                </FormField>
              </div>

              <FormField
                label="Portrait Photo"
                hint="Optional leadership portrait displayed alongside the message"
              >
                <MediaUpload
                  purpose="about"
                  kind="image"
                  value={form.principalPhotoUrl}
                  onChange={(principalPhotoUrl) =>
                    setForm((prev) => ({ ...prev, principalPhotoUrl }))
                  }
                />
              </FormField>

              <FormField label="Message" htmlFor="principal-message">
                <Textarea
                  id="principal-message"
                  rows={5}
                  value={form.principalMessage}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      principalMessage: e.target.value,
                    }))
                  }
                  placeholder="Write the Principal or Director's message to parents and students..."
                />
              </FormField>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}