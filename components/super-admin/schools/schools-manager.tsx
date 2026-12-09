"use client";

import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import { OnboardSchoolForm } from "./onboard-school-form";
import { SchoolsTable } from "./schools-table";
import { useSchools } from "./use-schools";

export default function SchoolsManager() {
  const {
    schools,
    loading,
    error,
    clearError,
    togglingId,
    onboardSchool,
    toggleSchoolActive,
  } = useSchools();

  const [showForm, setShowForm] = useState(false);

  function toggleOnboardingForm() {
    setShowForm((prev) => !prev);
    clearError();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggleOnboardingForm}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <FiPlus /> {showForm ? "Cancel" : "Onboard New School"}
        </button>
      </div>

      {!showForm && error && (
        <div
          role="alert"
          className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3"
        >
          {error}
        </div>
      )}

      {showForm && (
        <OnboardSchoolForm
          onSubmit={onboardSchool}
          onSuccess={() => setShowForm(false)}
        />
      )}

      <SchoolsTable
        schools={schools}
        loading={loading}
        togglingId={togglingId}
        onToggleActive={toggleSchoolActive}
      />
    </div>
  );
}