# Changelog

All notable changes to Skoolium will be documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]
## [0.1.0] - 2026-12-22

### Added

- **Admissions CRM — Stages**: Full CRUD and transaction-safe reorder API (`/api/admin/enquiries/stages`) with `crm.stages.manage` guard.
- **CMS — Gallery**: Full Edit flow (title, category, event date, image replacement) with orphan asset cleanup.
- **CMS — Achievements**: Full Edit flow, publish/draft toggle, and asset cleanup on image replace/delete.
- **CMS — Transfer Certificates**: Edit flow wired across `TcTable`, `TcManager`, and `useTcRecords`.
- **CMS — Mandatory Disclosure**: Edit flow wired for statutory documents table and workspace.

### Changed

- Unified client and API Zod validation schemas under `@/lib/validators`.
- Replaced hardcoded admin page role checks with `requireAdminPage` and unified `hasPermission` guards.
- Migrated app runtime database access away from legacy `prisma/db` to `controlDb` and `tenantDb`.
- Improved ARIA wiring (`id`, `aria-describedby`, `data-invalid`, label association) across shared RHF wrappers (`FormSelect`, `FormDatePicker`, `FormMediaUpload`).

### Fixed

- Synced `canExport` and `canCreate` UI gating in `AdmissionsBoard` with `hasPermission`.
- Split `PATCH /api/admin/enquiries` permission checks between `crm.enquiries.update` and `crm.enquiries.assign`.
- Fixed `ENQUIRY_SOURCES` value mismatch (`phone` -> `call`) in admissions types.
- Fixed `react-hooks/set-state-in-effect` lint errors in Gallery and TC hooks.
- **CMS — Notices**: Enabled full edit support in PATCH /api/admin/notices, prevented partial updates from resetting category/publish defaults, and fixed effect lint in useNotices.
- **CMS — Faculty**: Added missing module guard on /api/admin/faculty, prevented omitted fields from being overwritten on partial PATCH, and added R2 photo cleanup on replace/delete.
- **CMS — Programs**: Hardened partial PATCH in /api/admin/programs to strip all omitted fields and reset edit state on sheet close.
- **CMS — About & Campus Life**: Enforced campusLife module guard on /api/admin/institution-content, added best-effort cleanup for college accreditation PDFs and About photos, and fixed principal portrait sizing in AboutOverview.
- **Admin — Settings**: Added dedicated Branding & Announcement card so school name, logo, and announcement bar are editable; restricted tenant module toggles to optional modules only; added R2 cleanup on logo replacement/removal; added cross-section validation toast.

- **Admin — Staff**: Fixed mobile role dropdown displaying raw role slugs by passing items={ROLE_OPTIONS} and added aria-labels to action buttons.
