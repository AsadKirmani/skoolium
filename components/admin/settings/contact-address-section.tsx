"use client";

import { Input, Textarea } from "@/components/ui/form-controls";
import { isSafeGoogleMapPreviewUrl } from "./settings-helpers";
import type { SchoolSettings } from "./types";

interface ContactAddressSectionProps {
  data: SchoolSettings;
  onChangeField: <K extends keyof SchoolSettings>(
    key: K,
    value: SchoolSettings[K],
  ) => void;
}

export function ContactAddressSection({
  data,
  onChangeField,
}: ContactAddressSectionProps) {
  return (
    <section
      style={{ borderRadius: "var(--radius, 0.375rem)" }}
      className="bg-white border border-slate-200 p-5 space-y-4"
    >
      <h2 className="text-sm font-bold text-slate-900">
        Contact &amp; Address
      </h2>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Input
            required
            label="School Name"
            value={data.name}
            onChange={(e) => onChangeField("name", e.target.value)}
          />
        </div>

        <Input
          label="Phone Number"
          value={data.phone}
          onChange={(e) => onChangeField("phone", e.target.value)}
          placeholder="+91 98765 43210"
        />

        <Input
          label="WhatsApp Number"
          value={data.whatsapp}
          onChange={(e) => onChangeField("whatsapp", e.target.value)}
          placeholder="919876543210"
        />

        <div className="sm:col-span-2">
          <Input
            type="email"
            label="Email Address"
            value={data.email}
            onChange={(e) => onChangeField("email", e.target.value)}
            placeholder="office@school.edu.in"
          />
        </div>

        <div className="sm:col-span-2">
          <Textarea
            rows={2}
            label="School Address"
            value={data.address}
            onChange={(e) => onChangeField("address", e.target.value)}
            placeholder="Area, City, State"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Input
          label="Google Map Location (Contact Page & Footer)"
          value={data.mapEmbedUrl}
          onChange={(e) => onChangeField("mapEmbedUrl", e.target.value)}
          placeholder="Paste Google Maps Share Link or Embed Code (<iframe>)"
        />
        <p className="text-[11px] text-slate-500">
          Open your school on Google Maps → click <strong>Share</strong> → copy
          the <strong>Share link</strong> or <strong>Embed a map</strong> HTML
          and paste it here.
        </p>

        {isSafeGoogleMapPreviewUrl(data.mapEmbedUrl) && (
          <div className="h-44 rounded-lg overflow-hidden border border-slate-200">
            <iframe
              src={data.mapEmbedUrl}
              title="Map Preview"
              className="w-full h-full border-0"
              loading="lazy"
              sandbox="allow-scripts allow-same-origin"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}
      </div>
    </section>
  );
}