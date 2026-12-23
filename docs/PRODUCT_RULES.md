# Skoolium --- School Management Platform

## Product Rules & Requirements Document

**Document version:** 1.2 (Final Locked Baseline)\
**Status:** Approved for implementation and code review\
**Product type:** Multi-tenant School Management Platform (CMS + CRM +
ERP) with a common application and isolated tenant data

---

## 1. Product Overview

Skoolium is a unified, multi-tenant school management platform for
educational institutions. It provides a common application containing
three product areas: Website CMS, Admission CRM, and ERP. Institutions
use the same underlying application, business logic, and common data
architecture. Institution type determines applicable configurations,
academic structures, content fields, and workflows; it does not create a
separate application or a separate product implementation for each
category.

Skoolium supports both predefined website templates and
institution-specific custom website designs. Website presentation and
branding may differ between institutions, but the underlying CMS remains
the same.

The product is developed in phases. The current implementation baseline
covers:

1.  **Website CMS** --- manages public website content, academic
    programs, faculty, disclosures, and institutional notices.
2.  **Admission CRM** --- manages prospective students, multi-source
    enquiries, configurable admission pipelines, and append-only
    follow-up histories.

**ERP is part of the overall Skoolium product vision, but is not part of
the current CMS + CRM release.** ERP functionality will be introduced
through a separately scoped MVP phase using the same common platform and
tenant architecture.

### 1.1 Supported Institution Categories (`SchoolType`)

- `preschool` --- Preschool
- `k12` --- K-12 School
- `college` --- College

Each institution belongs to exactly one `school_type` that shapes
category-specific academic structures and content blocks without
duplicating the application or restricting common CMS modules.

### 1.2 Product Design Principles

- CMS, CRM, and ERP must use one common Skoolium application and
  shared underlying business logic across supported institution
  categories.
- Institution-specific differences must be handled through
  configuration, structured data models, and school-type-aware
  workflows---not separate applications, duplicated modules, or
  category-specific codebases.
- `school_type` may determine relevant academic structures, content
  fields, terminology, and workflows. It must not be used to
  arbitrarily disable common platform functionality.
- Website presentation may use predefined templates or
  institution-specific custom designs. A custom website design must
  not require a separate CMS, CRM, or ERP implementation.
- Tenant data must be physically isolated per institution.
- Roles map to explicit action-level permissions (`ROLE_PERMISSIONS`),
  never hardcoded role checks or arbitrary UI sections.
- Optional capability toggles (`enabled_modules`) must be backed by a
  clear business requirement---never added to restrict common modules.
- Code reviews and QA must validate implementation strictly against
  this specification.

---

## 2. Product Scope

### 2.1 Current Release Scope (v1.2 baseline)

The current release remains Website CMS + Admission CRM. The broader
product vision includes ERP, but ERP features must not be treated as
current-release requirements or defects.

#### Website CMS

Manages the public website of each institution:

- Institution profile, branding, timings, contact details, and top
  announcement bar (`Schools` metadata)
- About, campus facilities, and category-specific landing blocks
  (`Schools.institution_content` JSON---no separate custom `Pages`
  table in v1.2)
- Academic Programs & Courses (`Programs`)
- Faculty Directory (`Faculty`)
- Achievements & Toppers (`Achievements`)
- Gallery (`GalleryItems`)
- Notices, News & Events (`Notices`, with institutional events
  represented via `category = "Events"`---no separate `Events` table
  in v1.2)
- Mandatory Public Disclosures (`DisclosureDocs` +
  `Schools.disclosure_info`)
- Public Transfer Certificate Verification (`TcRecords`)
- Public enquiry capture forms routed into CRM with `idempotency_key`
  deduplication

#### Admission CRM

Manages admission-related enquiries and prospects:

- Multi-source enquiry capture (`website`, `whatsapp`, `walk_in`,
  `call`, `referral`) with `idempotency_key` deduplication
- Configurable pipeline stages (`CrmStages` with `position` and
  `is_final`)
- Institution-wide enquiry listing, filtering (`Assigned to Me`,
  `Unassigned`, `All`), and staff assignment (`assigned_to_user_id`)
- Append-only follow-up and communication history (`EnquiryLogs` with
  action types: `created`, `note`, `call`, `whatsapp`, `visit`,
  `follow_up`, `stage_change`)
- Scheduled follow-up tracking (`next_follow_up_at`)
- Admission pipeline view and enquiry reports

### 2.2 Future Phases and Current Non-Goals

The following are not part of the current CMS + CRM release and must not
be logged as current-release defects unless they block an existing
requirement:

- Additional granular CMS/CRM roles (`principal`, `receptionist`) and
  content approval queues
- Three-state content archiving (`ContentStatus` enum) and custom
  drag-and-drop page builders
- ERP modules until their respective MVP scope is approved and
  scheduled
- Advanced ERP capabilities such as HR/Payroll, Transport, Hostel,
  Library, LMS, and other institution-specific systems unless
  explicitly included in a later approved scope

---

## 3. Institution Categories (`SchoolType`)

### 3.1 Preschool (`preschool`)

Category-specific content via `Programs` and
`Schools.institution_content`:

- Age groups, early learning programs, play-based curriculum, daycare
  timings, and activity programs.

### 3.2 K-12 School (`k12`)

Category-specific content via `Programs`, `DisclosureDocs`, `TcRecords`,
and `Schools.institution_content`:

- Classes and grades, academic streams, board affiliation
  (CBSE/ICSE/State), mandatory public disclosure documents, and
  verifiable Transfer Certificates.

### 3.3 College (`college`)

Category-specific content via `Programs`, `Faculty`, `Achievements`, and
`Schools.institution_content`:

- Degrees, courses, eligibility, intake capacity, departments, faculty
  qualifications, and placement highlights.

### 3.4 Category Rules

1.  Every institution must have a valid `school_type` (`preschool`,
    `k12`, or `college`) assigned during onboarding.
2.  **Locked After Onboarding:** `school_type` is read-only for
    `school_admin` and all school-level staff. Only `super_admin` may
    update `school_type`.
3.  Changing `school_type` via `super_admin` must never silently delete
    existing content; stored records must be preserved and validated for
    UI compatibility before switching.
4.  Common CMS modules must remain accessible regardless of
    `school_type`.
5.  Category-specific form fields and workflow options must only appear
    where relevant to the institution category.
6.  School type is a configuration dimension within the common
    application, not a basis for creating a separate application,
    database codebase, or duplicated module implementation.
7.  Institution-specific branding, website templates, custom visual
    design, domain, and content are tenant-level settings and must not
    be confused with `school_type`.

---

## 4. Common Website CMS Modules

---

Module Backing Data Structure Purpose

---

Institution `Schools` (`theme_config`, Branding, domain/slug
Profile & Home `timings`, `announcement_text`) resolution, landing hero,
contact info

About & `Schools.institution_content` Institution overview, mission,
Facilities campus facilities, category
blocks

Academics / `Programs` Category-aware courses,
Programs grades, eligibility, syllabus
links

Faculty `Faculty` Teaching staff profiles,
qualifications, departments

Achievements `Achievements` Session-wise toppers, ranks,
and awards

Gallery `GalleryItems` Categorized photos and event
albums

Notices & `Notices` Public circulars,
Events (`category = "Events"` for announcements, events,
events) attachments

Mandatory `DisclosureDocs` + Regulatory and affiliation
Disclosures `Schools.disclosure_info` compliance documents

TC `TcRecords` Publicly verifiable Transfer
Verification Certificates

Admissions & `AdmissionEnquiries` Public lead submission into
Enquiry Form (write-only public endpoint) CRM
-----------------------------------------------------------------------------

### 4.1 Website Presentation and Design Rules

1.  Skoolium may provide predefined website templates that institutions
    can select during onboarding or later configuration.
2.  Skoolium may also provide an institution-specific custom website
    design when requested by a school.
3.  A predefined or custom design changes the public website's
    presentation, layout, and branding only. It must use the same
    underlying CMS data, content rules, APIs, and permissions.
4.  Custom website design must not result in a separate school-specific
    CMS, CRM, or ERP codebase.
5.  Website templates and custom designs must consume the common content
    model wherever the relevant content is available. Any genuinely new
    content requirement must be evaluated as a common product capability
    or a school-type-specific configuration---not implemented as an
    isolated one-off backend.

### 4.2 Common Module Rules

1.  All common modules are available to every supported `school_type`
    without category-based lockouts.
2.  Navigation visibility may be toggled per school via configuration;
    hiding a module from public navigation must never delete its records
    or restrict admin CRUD access.
3.  Empty modules must hide gracefully or display an appropriate empty
    state---never misleading placeholder/dummy content on the public
    website.

### 4.3 Optional Modules (`enabled_modules`)

`Schools.enabled_modules` is strictly reserved for business-justified
optional or paid modules (e.g., ERP modules, Online Fee Payment, Alumni
Portal, Hostel, Transport, Placement Portal)---never as a toggle to
disable common CMS modules.

---

## 5. Website Content Rules

### 5.1 Content Ownership

Each institution exclusively owns all records stored inside its isolated
tenant database/schema.

### 5.2 Content Lifecycle (Locked to Two-State Boolean)

- Publishable CMS models (`Programs`, `Faculty`, `Achievements`,
  `GalleryItems`, `Notices`) use a two-state lifecycle governed by
  `is_published: Boolean`:
  - `false` --- **Draft / Unpublished** (hidden from all public
    routes and public APIs; preserved safely in the database).
  - `true` --- **Published** (visible on the public website
    according to institution configuration).
- Unpublishing (`is_published = false`) serves as the v1.2 mechanism
  for taking down/archiving older content without deleting data.
- **Direct Publishing:** Both `school_admin` and `cms_manager` can
  publish and unpublish content directly without an approval workflow.

### 5.3 Gallery Rules

`GalleryItems` is a common CMS module supporting image upload,
category/album tagging (`category`, `event_date`), metadata editing,
direct publishing/unpublishing (`is_published`), deletion, and public
display across all `school_type` categories.

### 5.4 Public Website Rules

1.  Public website visitors require no authentication.
2.  Public routes must resolve tenant identity strictly via trusted
    host/domain (`custom_domain`) or validated `slug`.
3.  Public API responses must return only `is_published = true` records
    and must never expose unpublished drafts, internal admin metadata,
    or CRM records.
4.  Public enquiry forms must enforce strict schema validation, rate
    limiting, and `idempotency_key` deduplication.

---

## 6. Admission CRM Rules

### 6.1 Configurable Enquiry Pipeline (`CrmStages`)

- Each institution manages its own ordered pipeline stages (`name`,
  `position`, `is_final`).
- Tenant provisioning must seed a default stage set (e.g., `New`,
  `Contacted`, `Follow-up`, `Campus Visit`, `Interested`, `Admitted`
  \[`is_final = true`\], `Closed / Lost` \[`is_final = true`\]).
- Moving an enquiry into an `is_final` stage closes the active
  follow-up loop and marks the record ready for future Phase 5 ERP
  student conversion.

### 6.2 Enquiry Visibility, Ownership & Assignment

- Every enquiry belongs exclusively to one institution's tenant store.
- **Institution-Wide CRM Visibility:** All authenticated `crm_manager`
  and `school_admin` users can view all enquiries within their
  institution so walk-ins and follow-ups continue smoothly if an
  assigned staff member is absent.
- The CRM listing UI must provide default quick-filter tabs:
  **Assigned to Me**, **Unassigned**, and **All**.
- Enquiries may be assigned or reassigned to any active Control Plane
  `Users.id` belonging to that institution with CRM access.
- Duplicate public or retried submissions must be blocked via the
  unique `idempotency_key` constraint.

### 6.3 Append-Only Follow-Up Records (`EnquiryLogs`)

- Each log entry captures: `enquiry_id`, `user_id`, `action`
  (`created`, `note`, `call`, `whatsapp`, `visit`, `follow_up`,
  `stage_change`), `remark`, optional `next_follow_up_at`, and
  `created_at`.
- `EnquiryLogs` are strictly **append-only**; adding a follow-up must
  never overwrite or delete previous logs.
- Any follow-up log that sets `next_follow_up_at` or changes
  `stage_id` must atomically update `AdmissionEnquiries` inside a
  single database transaction.

### 6.4 Enquiry Privacy

- Admission enquiries contain parent and student PII and must never be
  accessible through public routes or unauthenticated APIs.
- Sensitive identifiers must not be unnecessarily leaked in public
  URLs or client logs.
- Bulk enquiry exports are restricted strictly to roles holding
  `crm.enquiries.export` (`school_admin` and `crm_manager`).

---

## 7. Roles and Responsibilities (`UserRole`)

### 7.1 Locked v1.2 Roles

| Role Key       | Scope                                        | Responsibilities & Boundaries                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `super_admin`  | Platform (Control Plane, `school_id = null`) | **Does not hold unrestricted permissions.** Allowed only: **Platform operations** (onboard/provision schools, change `school_type`, manage domains, `provisioning_status`, `enabled_modules`, fleet migrations), **School settings & staff support** (`school.profile.edit`, `school.users.manage`), and **View-only CMS & CRM analytics** (`cms.content.view`, `crm.enquiries.view_all`). **No CMS or CRM write, publish, delete, export, or stage-mutation access.** |
| `school_admin` | Single Institution                           | Full control over **Institution Settings & Staff** (`school.profile.edit`, `school.users.manage`), **Full CMS**, and **Full CRM** (enquiries, follow-up logs, exports, and `CrmStages`). **No platform permissions** (cannot provision schools, modify `school_type`, or toggle platform-controlled modules).                                                                                                                                                          |
| `cms_manager`  | Single Institution                           | **Full Website CMS access** — view, create, edit, delete, and directly publish/unpublish all CMS content (`Programs`, `Faculty`, `Achievements`, `GalleryItems`, `Notices`, `DisclosureDocs`, `TcRecords`, `institution_content`). **No CRM, institution settings/staff, or platform access.**                                                                                                                                                                         |
| `crm_manager`  | Single Institution                           | **Full Admission CRM access** — view all institution enquiries, create/update/assign enquiries, add append-only follow-up logs, export CRM reports, and manage configurable pipeline stages (`CrmStages`). **No CMS, institution settings/staff, or platform access.**                                                                                                                                                                                                 |

### 7.2 Deferred Roles (Out of v1.2 Scope)

- **Phase 4:** `principal`, `receptionist`
- **Phase 5 (ERP):** `accountant`, `teacher`, `parent`, `student`,
  `librarian`, `transport_manager`

---

## 8. Authorization and Permission Rules

### 8.1 Action-Level RBAC Implementation

- Permissions must be defined in a central `ROLE_PERMISSIONS`
  configuration map and checked via a shared server-side helper
  (`hasPermission(user.role, permission)`).
- Route handlers, API endpoints, and Server Actions must check
  **permissions**, never hardcode `role === '...'` comparisons,
  ensuring future Phase 4/5 roles require only config additions.
- Hiding UI elements is strictly cosmetic; every mutation and private
  read must enforce authentication, tenant membership, and
  action-level permission on the server.

### 8.2 Core Permission Keys & Access Matrix

> **Strict Least-Privilege Rule:** `super_admin` is **not** a wildcard role and does not inherit CMS/CRM write permissions. Its scope is explicitly limited to Platform administration, School settings/staff support, and **read-only CMS/CRM visibility** for analytics.

| Permission Group                  | Permission Keys                                                                                                     |      `super_admin`      | `school_admin` | `cms_manager` | `crm_manager` |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------- | :---------------------: | :------------: | :-----------: | :-----------: |
| **Platform Admin**                | `platform.schools.provision`, `platform.schools.change_type`, `platform.schools.manage_modules`                     |        **Allow**        |      Deny      |     Deny      |     Deny      |
| **School Settings & Staff**       | `school.profile.edit`, `school.users.manage`                                                                        |        **Allow**        |   **Allow**    |     Deny      |     Deny      |
| **CMS — View (Analytics / Read)** | `cms.content.view`                                                                                                  | **Allow** _(View-only)_ |   **Allow**    |   **Allow**   |     Deny      |
| **CMS — Mutations**               | `cms.content.write`, `cms.content.publish`, `cms.content.delete`                                                    |          Deny           |   **Allow**    |   **Allow**   |     Deny      |
| **CRM — View (Analytics / Read)** | `crm.enquiries.view_all`                                                                                            | **Allow** _(View-only)_ |   **Allow**    |     Deny      |   **Allow**   |
| **CRM — Operations & Stages**     | `crm.enquiries.create`, `crm.enquiries.update`, `crm.enquiries.assign`, `crm.enquiries.export`, `crm.stages.manage` |          Deny           |   **Allow**    |     Deny      |   **Allow**   |

## 9. Multi-Tenant Data Isolation Architecture

Skoolium enforces **physical tenant isolation** on Prisma ORM 8 across
two planes:

### 9.1 Two-Plane Separation

1.  **Control Plane (`public` global database):** Stores `Schools`
    (`id`, `slug`, `custom_domain`, `tenant_key`, `db_connection_ref`,
    `provisioning_status`, `school_type`, `enabled_modules`,
    profile/theme/content configs) and `Users` (authentication
    credentials, `school_id`, `role`).
2.  **Tenant Data Plane (Isolated Database or Schema per School):**
    Stores all institution-owned CMS, CRM, and future ERP tables without
    mixing rows across schools or carrying redundant `school_id` columns
    on tenant tables.

### 9.2 Isolation & Security Rules

1.  Admin requests must resolve the tenant exclusively from the
    authenticated server-side session (`user.schoolId`).
    Client-submitted `school_id` or `tenant_key` headers/payloads must
    never override session routing.
2.  Public requests must resolve the tenant exclusively from trusted
    host headers (`custom_domain`) or validated route `slug`.
3.  Tenant Prisma clients must be pooled safely via an in-memory LRU
    cache keyed by `tenant_key` and never shared across mismatched
    requests.
4.  Backups, restores, and data exports must operate independently per
    institution at the tenant database/schema level.
5.  Cross-tenant isolation must be verified via automated API and
    database access tests prior to production launch.

---

## 10. Data Integrity & Provisioning Rules

- Multi-step mutations (e.g., logging an `EnquiryLog` + updating
  `AdmissionEnquiries.stage_id` and `next_follow_up_at`) must execute
  inside atomic `prisma.$transaction()` blocks.
- Cross-plane user references stored inside Tenant DBs
  (`assigned_to_user_id`, `user_id`) must be validated against active
  Control Plane `Users` belonging to the same school before saving.
- School onboarding must execute as an idempotent provisioning
  workflow:
  1.  Create Control Plane `Schools` record
      (`provisioning_status = "pending"`).
  2.  Provision isolated tenant database/schema and run Prisma 8
      migrations.
  3.  Seed default `CrmStages` and initial `school_admin` account.
  4.  Transition `provisioning_status` to `"active"`.
- Schema migrations must first pass on a staging/sandbox tenant before
  rolling out sequentially to active school tenants with per-tenant
  migration logging.

---

## 11. Feature Configuration Rules

- **Configuration** controls presentation and workflow behavior
  (`theme_config`, `timings`, navigation visibility, custom
  `CrmStages`, `institution_content`) and may adapt relevant fields or
  workflows to `school_type`.
- **Website design configuration** controls the selected predefined
  template or institution-specific visual design. It must not fork the
  underlying CMS, CRM, or ERP implementation.
- **Capability (`enabled_modules`)** controls whether a genuinely
  optional or paid module is enabled for a tenant. It must not be used
  to create separate CMS/CRM/ERP variants for different school types.
- Hiding a navigation link must never delete underlying data, alter
  `school_type`, or weaken server-side API authorization.

---

## 12. Product Development Phases

1.  **Phase 1 --- Control Plane & Isolated Tenant Foundation:** Split
    Prisma 8 Control Plane and Tenant contracts, tenant client LRU
    resolver, automated school onboarding/provisioning, `SchoolType`
    setup, and domain/slug routing.
2.  **Phase 2 --- Website CMS Completion:** Complete all common CMS
    modules (`Programs`, `Faculty`, `Achievements`, `GalleryItems`,
    `Notices`, `DisclosureDocs`, `TcRecords`, `institution_content`),
    direct `is_published` toggles, and public website rendering. Support
    predefined website templates and a common CMS data contract for
    institution-specific designs.
3.  **Phase 3 --- Admission CRM Completion:** Complete configurable
    `CrmStages`, public form intake with `idempotency_key`,
    institution-wide listing with filter tabs (`Assigned to Me`,
    `Unassigned`, `All`), lead assignment, append-only `EnquiryLogs`,
    and reports.
4.  **Phase 4 --- Stabilization & Production Readiness:** Cross-tenant
    security test suite, input validation hardening, automated tenant
    backup/migration runners, monitoring, restore verification, and
    production operations. Additional roles may be introduced only when
    supported by a clear operational requirement.
5.  **Phase 5 --- ERP MVP:** Introduce a common ERP foundation and the
    approved MVP capabilities: student records, fee collection and fee
    records, online UPI payment deep links, cash payment recording, fee
    receipts, attendance, and results. Support applicable school-type
    differences through shared models and configuration. Provide
    WhatsApp notifications for fee dues and absence notifications where
    the required integrations and consent/operational requirements are
    in place. Define the exact workflows and data model before
    implementation.
6.  **Later ERP Phases --- Advanced Operations:** LMS, HR/Payroll,
    Transport, Hostel, Library, advanced timetable/exam operations, and
    other capabilities remain future scope unless separately approved.

---

## 13. Code Review Rules

Every code review finding must be classified into one of four
categories:

1.  **Confirmed Bug:** Violates an established rule in this
    specification (e.g., `is_published = false` record returned on
    public route, follow-up log overwriting history).
2.  **Security Issue:** Violates authentication, `ROLE_PERMISSIONS`
    authorization, or tenant isolation boundaries (e.g., `school_admin`
    modifying `school_type`, `cms_manager` reading CRM API,
    client-spoofed tenant routing).
3.  **Unaddressed Edge Case (Product Decision):** Rare workflow edge
    case not explicitly covered above (must not be logged as a confirmed
    bug until decided).
4.  **Future-Phase Feature:** Belongs to a later approved phase (not a
    current-release defect unless it blocks an existing current-release
    requirement).

**Required Finding Format:** Classification \| Severity \| Exact File &
Line \| Expected Behavior \| Actual Behavior \| Reproduction Steps \|
Impact \| Minimal Recommended Fix.

---

## 14. Acceptance Criteria (v1.2 Product Baseline)

- Every institution resolves cleanly to its isolated tenant
  database/schema via `custom_domain`/`slug` (public) or session
  `school_id` (admin).
- All 3 `SchoolType` categories operate with all common CMS modules
  available, and `school_type` edits are blocked for everyone except
  `super_admin`.
- `is_published = false` records never appear in any public route or
  public API response.
- `super_admin` holds only platform permissions, school settings/staff permissions, and view-only CMS/CRM analytics (`cms.content.view`, `crm.enquiries.view_all`), and receives `403 Forbidden` on all CMS/CRM mutation, export, and stage-management endpoints.
- `school_admin` has full access to institution settings/staff, Website CMS, and Admission CRM within its own tenant, and receives `403 Forbidden` on all `platform.*` endpoints.
- `cms_manager` has full Website CMS access (view, create, edit, delete, and direct publish/unpublish without approval queues), and receives `403 Forbidden` on all CRM, school settings/staff, and platform endpoints.
- `crm_manager` has full Admission CRM access (institution-wide enquiry listing with `Assigned to Me`, `Unassigned`, and `All` filter tabs, create/update/assign, append-only logs, CSV export, and `CrmStages` management), and receives `403 Forbidden` on all CMS, school settings/staff, and platform endpoints.
- Public enquiry submissions deduplicate reliably via
  `idempotency_key` and never leak CRM data publicly.
- `EnquiryLogs` remain strictly append-only and transactionally sync
  `next_follow_up_at` and `stage_id` on `AdmissionEnquiries`.
- All authorization checks execute via the central `ROLE_PERMISSIONS`
  helper on the server.
- Automated tenant provisioning and fleet migrations run reproducibly
  from a clean state without manual database edits.
- All supported institution categories use the same underlying
  Skoolium application and common CMS/CRM business logic; school-type
  differences are configuration- and data-driven.
- Predefined website templates and institution-specific custom designs
  use the common CMS backend and do not require separate CMS/CRM/ERP
  implementations.
- ERP remains outside the current CMS + CRM release until the ERP MVP
  phase is explicitly started; ERP MVP scope is limited to the
  approved capabilities in Section 12.
