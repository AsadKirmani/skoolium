# Changelog

All notable changes to Skoolium will be documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-23

### Security

- Hardened `optionalStorageKeyOrUrlSchema` and `googleMapsEmbedSchema` in `lib/validators/primitives.ts` (strict scheme/key regex, single `<iframe>` embed check, host/path/port/credential guards).
- Enforced strict 64-char hex key check, 3-part format validation, 12-byte IV, and explicit 16-byte GCM `authTagLength` in `lib/prisma/crypto.ts`.
- Aligned `lib/maps.ts` with strict iframe/host/path/credential rules, `3xx` redirect status check, and 4th-hop short-link resolution.
- Enforced `UPLOAD_POLICY` MIME-vs-purpose and file-size bounds, raw `%2e%2e` path traversal check, `schoolId` validation, and download TTL limits in `lib/storage.ts`.
- Gated `x-vercel-forwarded-for` and `x-forwarded-host` behind trusted proxy env flags (`VERCEL=1` / `TRUST_PROXY_HEADERS=true`), tightened IPv4/IPv6 validation, and fixed `maxRequests <= 0` handling in `lib/rate-limit.ts` and `lib/tenant.ts`.
- Added strict `isValidCustomDomain` validation, exact local-host check (preventing `localhost.evil.com` `http://` downgrade), whitespace-only password rejection, and login password length caps across `lib/url-helpers.ts` and `lib/validators/auth.ts`.
- Added runtime role validation, stale JWT `schoolId` mismatch invalidation, and `enabledModules` sanitization in `lib/auth.ts` and `lib/guards.ts`.
- Reused hardened `safeUrlOrPathSchema` for `safeAssetUrlSchema` in `lib/api-helpers.ts`.

### Changed

- Added Phase 2A Vitest unit test suite covering core RBAC, capabilities, validators, crypto, maps, storage, tenant resolution, rate limiting, guards, auth, pagination, URL, and date utilities.

### Fixed

- Kept common modules active in `isSchoolModuleActive` (`lib/institution-capabilities.ts`) even when raw config sets them to `false`.
- Wrapped `intField`/`optionalIntField` defaults and optionals on the outer Zod schema, normalized whitespace in `optionalUrlSchema`/`optionalWhatsappSchema`, and aligned WhatsApp validation to 10–15 digits (`lib/validators/primitives.ts`).
- Added empty-update guards on all `update*` schemas, removed `.partial()` + `.default()` coupling, unified `displayOrderUpdateSchema`, and fixed unreachable `"Upload a photo"` error in `lib/validators/website.ts`.
- Tightened school phone validation (10–15 digits), lowercased and normalized blank email values, and removed redundant union errors in `lib/validators/settings.ts`.
- Aligned blank `childDob` handling, restored optional `childDob` key inference for Prisma `JsonValue`, failed closed on invalid runtime `schoolType`, and raised honeypot length cap in `lib/validators/admissions.ts`.
- Enforced strict ISO-8601 parsing (rejecting rollover dates like `2026-02-31` and naive datetimes) in `lib/date-utils.ts` and `lib/pagination.ts`.
- Fixed `requireAdminPage` redirect loop on `TenantResolutionError` (`/admin` to `/login`) in `lib/guards.ts`.
- Added safe `TENANT_LRU_MAX` parsing and stale pool eviction on inactive/missing DB references in `lib/prisma/resolver.ts`.
- Restored plain-slug resolution in `lib/tenant.ts` and split `slug` vs `customDomain` lookups.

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
