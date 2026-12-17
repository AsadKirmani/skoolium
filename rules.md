# Skoolium — School CMS & Admission CRM

## Product Rules & Requirements Document

**Document version:** 1.1 (Final Locked Baseline)  
**Status:** Approved for implementation and code review  
**Product type:** Multi-tenant School Website CMS + Admission CRM (Isolated-Tenant, ERP-Ready Foundation)

---

## 1. Product Overview

Skoolium is a multi-tenant platform that enables educational institutions to manage their public-facing websites and admission enquiries from a centralized admin system. It is built on a physically isolated tenant architecture (Control Plane + Isolated Tenant Database/Schema) so institutional ERP modules can be added in later phases without re-architecting the core platform.

The v1.1 release consists of two primary modules:

1. **Website CMS** — manages public website content, academic programs, faculty, disclosures, and institutional notices.
2. **Admission CRM** — manages prospective students, multi-source enquiries, configurable admission pipelines, and append-only follow-up histories.

### 1.1 Supported Institution Categories (`SchoolType`)

- `preschool` — Preschool
- `k12` — K-12 School
- `college` — College

Each institution belongs to exactly one `school_type` that shapes category-specific academic structures and content blocks without duplicating the application or restricting common CMS modules.

### 1.2 Product Design Principles

- Common functionality must remain common across all institution categories.
- Institution-specific differences must be handled through structured models (`Programs`, `Faculty`) and scoped JSON configurations (`institution_content`, `disclosure_info`, `theme_config`).
- Roles map to explicit action-level permissions (`ROLE_PERMISSIONS`), never hardcoded role checks or arbitrary UI sections.
- Tenant data must be physically isolated per institution.
- Optional capability toggles (`enabled_modules`) must be backed by a clear business requirement—never added to restrict common modules.
- Code reviews and QA must validate implementation strictly against this specification.

---

## 2. Product Scope

### 2.1 Current Release Scope (v1.1)

#### Website CMS

Manages the public website of each institution:

- Institution profile, branding, timings, contact details, and top announcement bar (`Schools` metadata)
- About, campus facilities, and category-specific landing blocks (`Schools.institution_content` JSON—no separate custom `Pages` table in v1.1)
- Academic Programs & Courses (`Programs`)
- Faculty Directory (`Faculty`)
- Achievements & Toppers (`Achievements`)
- Gallery (`GalleryItems`)
- Notices, News & Events (`Notices`, with institutional events represented via `category = "Events"`—no separate `Events` table in v1.1)
- Mandatory Public Disclosures (`DisclosureDocs` + `Schools.disclosure_info`)
- Public Transfer Certificate Verification (`TcRecords`)
- Public enquiry capture forms routed into CRM with `idempotency_key` deduplication

#### Admission CRM

Manages admission-related enquiries and prospects:

- Multi-source enquiry capture (`website`, `whatsapp`, `walk_in`, `call`, `referral`) with `idempotency_key` deduplication
- Configurable pipeline stages (`CrmStages` with `position` and `is_final`)
- Institution-wide enquiry listing, filtering (`Assigned to Me`, `Unassigned`, `All`), and staff assignment (`assigned_to_user_id`)
- Append-only follow-up and communication history (`EnquiryLogs` with action types: `created`, `note`, `call`, `whatsapp`, `visit`, `follow_up`, `stage_change`)
- Scheduled follow-up tracking (`next_follow_up_at`)
- Admission pipeline view and enquiry reports

### 2.2 Out of Scope for v1.1 (Future Phases)

The following belong to Phase 4/5 and must not be logged as v1.1 defects unless they block an existing v1.1 requirement:

- Additional granular CMS/CRM roles (`principal`, `receptionist`) and content approval queues
- Three-state content archiving (`ContentStatus` enum) and custom drag-and-drop page builders
- Cloud-First ERP modules: Branches, Academic Years, Student Information System (`Students`, `Guardians`, `StudentEnrollments`), 1-to-1 CRM-to-Student conversion, Decoupled Fee Engine, targeted offline queue (Daily Attendance and Cash/Cheque Fees), Exams, Timetable, HR/Payroll, Transport, Hostel, and Library

---

## 3. Institution Categories (`SchoolType`)

### 3.1 Preschool (`preschool`)

Category-specific content via `Programs` and `Schools.institution_content`:

- Age groups, early learning programs, play-based curriculum, daycare timings, and activity programs.

### 3.2 K-12 School (`k12`)

Category-specific content via `Programs`, `DisclosureDocs`, `TcRecords`, and `Schools.institution_content`:

- Classes and grades, academic streams, board affiliation (CBSE/ICSE/State), mandatory public disclosure documents, and verifiable Transfer Certificates.

### 3.3 College (`college`)

Category-specific content via `Programs`, `Faculty`, `Achievements`, and `Schools.institution_content`:

- Degrees, courses, eligibility, intake capacity, departments, faculty qualifications, and placement highlights.

### 3.4 Category Rules

1. Every institution must have a valid `school_type` (`preschool`, `k12`, or `college`) assigned during onboarding.
2. **Locked After Onboarding:** `school_type` is read-only for `school_admin` and all school-level staff. Only `super_admin` may update `school_type`.
3. Changing `school_type` via `super_admin` must never silently delete existing content; stored records must be preserved and validated for UI compatibility before switching.
4. Common CMS modules must remain accessible regardless of `school_type`.
5. Category-specific form fields must only appear for relevant institution categories.

---

## 4. Common Website CMS Modules

| Module                     | Backing Data Structure                                     | Purpose                                                           |
| -------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| Institution Profile & Home | `Schools` (`theme_config`, `timings`, `announcement_text`) | Branding, domain/slug resolution, landing hero, contact info      |
| About & Facilities         | `Schools.institution_content`                              | Institution overview, mission, campus facilities, category blocks |
| Academics / Programs       | `Programs`                                                 | Category-aware courses, grades, eligibility, syllabus links       |
| Faculty                    | `Faculty`                                                  | Teaching staff profiles, qualifications, departments              |
| Achievements               | `Achievements`                                             | Session-wise toppers, ranks, and awards                           |
| Gallery                    | `GalleryItems`                                             | Categorized photos and event albums                               |
| Notices & Events           | `Notices` (`category = "Events"` for events)               | Public circulars, announcements, events, attachments              |
| Mandatory Disclosures      | `DisclosureDocs` + `Schools.disclosure_info`               | Regulatory and affiliation compliance documents                   |
| TC Verification            | `TcRecords`                                                | Publicly verifiable Transfer Certificates                         |
| Admissions & Enquiry Form  | `AdmissionEnquiries` (write-only public endpoint)          | Public lead submission into CRM                                   |

### 4.1 Common Module Rules

1. All common modules are available to every supported `school_type` without category-based lockouts.
2. Navigation visibility may be toggled per school via configuration; hiding a module from public navigation must never delete its records or restrict admin CRUD access.
3. Empty modules must hide gracefully or display an appropriate empty state—never misleading placeholder/dummy content on the public website.

### 4.2 Optional Modules (`enabled_modules`)

`Schools.enabled_modules` is strictly reserved for business-justified optional or paid modules (e.g., ERP modules, Online Fee Payment, Alumni Portal, Hostel, Transport, Placement Portal)—never as a toggle to disable common CMS modules.

---

## 5. Website Content Rules

### 5.1 Content Ownership

Each institution exclusively owns all records stored inside its isolated tenant database/schema.

### 5.2 Content Lifecycle (Locked to Two-State Boolean)

- Publishable CMS models (`Programs`, `Faculty`, `Achievements`, `GalleryItems`, `Notices`) use a two-state lifecycle governed by `is_published: Boolean`:
  - `false` — **Draft / Unpublished** (hidden from all public routes and public APIs; preserved safely in the database).
  - `true` — **Published** (visible on the public website according to institution configuration).
- Unpublishing (`is_published = false`) serves as the v1.1 mechanism for taking down/archiving older content without deleting data.
- **Direct Publishing:** Both `school_admin` and `cms_manager` can publish and unpublish content directly without an approval workflow.

### 5.3 Gallery Rules

`GalleryItems` is a common CMS module supporting image upload, category/album tagging (`category`, `event_date`), metadata editing, direct publishing/unpublishing (`is_published`), deletion, and public display across all `school_type` categories.

### 5.4 Public Website Rules

1. Public website visitors require no authentication.
2. Public routes must resolve tenant identity strictly via trusted host/domain (`custom_domain`) or validated `slug`.
3. Public API responses must return only `is_published = true` records and must never expose unpublished drafts, internal admin metadata, or CRM records.
4. Public enquiry forms must enforce strict schema validation, rate limiting, and `idempotency_key` deduplication.

---

## 6. Admission CRM Rules

### 6.1 Configurable Enquiry Pipeline (`CrmStages`)

- Each institution manages its own ordered pipeline stages (`name`, `position`, `is_final`).
- Tenant provisioning must seed a default stage set (e.g., `New`, `Contacted`, `Follow-up`, `Campus Visit`, `Interested`, `Admitted` [`is_final = true`], `Closed / Lost` [`is_final = true`]).
- Moving an enquiry into an `is_final` stage closes the active follow-up loop and marks the record ready for future Phase 5 ERP student conversion.

### 6.2 Enquiry Visibility, Ownership & Assignment

- Every enquiry belongs exclusively to one institution's tenant store.
- **Institution-Wide CRM Visibility:** All authenticated `crm_manager` and `school_admin` users can view all enquiries within their institution so walk-ins and follow-ups continue smoothly if an assigned staff member is absent.
- The CRM listing UI must provide default quick-filter tabs: **Assigned to Me**, **Unassigned**, and **All**.
- Enquiries may be assigned or reassigned to any active Control Plane `Users.id` belonging to that institution with CRM access.
- Duplicate public or retried submissions must be blocked via the unique `idempotency_key` constraint.

### 6.3 Append-Only Follow-Up Records (`EnquiryLogs`)

- Each log entry captures: `enquiry_id`, `user_id`, `action` (`created`, `note`, `call`, `whatsapp`, `visit`, `follow_up`, `stage_change`), `remark`, optional `next_follow_up_at`, and `created_at`.
- `EnquiryLogs` are strictly **append-only**; adding a follow-up must never overwrite or delete previous logs.
- Any follow-up log that sets `next_follow_up_at` or changes `stage_id` must atomically update `AdmissionEnquiries` inside a single database transaction.

### 6.4 Enquiry Privacy

- Admission enquiries contain parent and student PII and must never be accessible through public routes or unauthenticated APIs.
- Sensitive identifiers must not be unnecessarily leaked in public URLs or client logs.
- Bulk enquiry exports are restricted strictly to roles holding `crm.enquiries.export` (`school_admin` and `crm_manager`).

---

## 7. Roles and Responsibilities (`UserRole`)

### 7.1 Locked v1.1 Roles

| Role Key       | Scope                                        | Responsibilities                                                                                                                                                                                                 |
| -------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `super_admin`  | Platform (Control Plane, `school_id = null`) | Onboard/provision schools, change `school_type`, manage domains, `provisioning_status`, `enabled_modules`, fleet migrations, and support troubleshooting                                                         |
| `school_admin` | Single Institution                           | Full control over institution profile, staff accounts, role assignments, CMS content, CRM pipeline/stages, enquiries, and reports (cannot modify `school_type`)                                                  |
| `cms_manager`  | Single Institution                           | Create, edit, delete, and **directly publish/unpublish** CMS content (`Programs`, `Faculty`, `Achievements`, `GalleryItems`, `Notices`, `DisclosureDocs`, `TcRecords`, `institution_content`); **no CRM access** |
| `crm_manager`  | Single Institution                           | View all institution enquiries, create/update/assign enquiries, add append-only follow-up logs, manage pipeline moves, and view/export CRM reports; **no CMS write access**                                      |

### 7.2 Deferred Roles (Out of v1.1 Scope)

- **Phase 4:** `principal`, `receptionist`
- **Phase 5 (ERP):** `accountant`, `teacher`, `parent`, `student`, `librarian`, `transport_manager`

---

## 8. Authorization and Permission Rules

### 8.1 Action-Level RBAC Implementation

- Permissions must be defined in a central `ROLE_PERMISSIONS` configuration map and checked via a shared server-side helper (`hasPermission(user.role, permission)`).
- Route handlers, API endpoints, and Server Actions must check **permissions**, never hardcode `role === '...'` comparisons, ensuring future Phase 4/5 roles require only config additions.
- Hiding UI elements is strictly cosmetic; every mutation and private read must enforce authentication, tenant membership, and action-level permission on the server.

### 8.2 Core Permission Keys & Access Matrix

| Permission Group               | Example Keys                                                                                                             | `super_admin` | `school_admin` | `cms_manager` | `crm_manager`        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------- | -------------- | ------------- | -------------------- |
| **Platform Admin**             | `platform.schools.provision`, `platform.schools.change_type`                                                             | Allow         | Deny           | Deny          | Deny                 |
| **Institution Settings**       | `school.profile.edit`, `school.users.manage`                                                                             | Support       | Allow          | Deny          | Deny                 |
| **CMS Read / Write / Publish** | `cms.content.view`, `cms.content.write`, `cms.content.publish`, `cms.content.delete`                                     | Support       | Allow          | Allow         | Read-only (optional) |
| **CRM Pipeline & Leads**       | `crm.enquiries.view_all`, `crm.enquiries.create`, `crm.enquiries.update`, `crm.enquiries.assign`, `crm.enquiries.export` | Support       | Allow          | Deny          | Allow                |
| **CRM Stage Config**           | `crm.stages.manage`                                                                                                      | Support       | Allow          | Deny          | Deny                 |

---

## 9. Multi-Tenant Data Isolation Architecture

Skoolium enforces **physical tenant isolation** on Prisma ORM 8 across two planes:

### 9.1 Two-Plane Separation

1. **Control Plane (`public` global database):** Stores `Schools` (`id`, `slug`, `custom_domain`, `tenant_key`, `db_connection_ref`, `provisioning_status`, `school_type`, `enabled_modules`, profile/theme/content configs) and `Users` (authentication credentials, `school_id`, `role`).
2. **Tenant Data Plane (Isolated Database or Schema per School):** Stores all institution-owned CMS, CRM, and future ERP tables without mixing rows across schools or carrying redundant `school_id` columns on tenant tables.

### 9.2 Isolation & Security Rules

1. Admin requests must resolve the tenant exclusively from the authenticated server-side session (`user.schoolId`). Client-submitted `school_id` or `tenant_key` headers/payloads must never override session routing.
2. Public requests must resolve the tenant exclusively from trusted host headers (`custom_domain`) or validated route `slug`.
3. Tenant Prisma clients must be pooled safely via an in-memory LRU cache keyed by `tenant_key` and never shared across mismatched requests.
4. Backups, restores, and data exports must operate independently per institution at the tenant database/schema level.
5. Cross-tenant isolation must be verified via automated API and database access tests prior to production launch.

---

## 10. Data Integrity & Provisioning Rules

- Multi-step mutations (e.g., logging an `EnquiryLog` + updating `AdmissionEnquiries.stage_id` and `next_follow_up_at`) must execute inside atomic `prisma.$transaction()` blocks.
- Cross-plane user references stored inside Tenant DBs (`assigned_to_user_id`, `user_id`) must be validated against active Control Plane `Users` belonging to the same school before saving.
- School onboarding must execute as an idempotent provisioning workflow:
  1. Create Control Plane `Schools` record (`provisioning_status = "pending"`).
  2. Provision isolated tenant database/schema and run Prisma 8 migrations.
  3. Seed default `CrmStages` and initial `school_admin` account.
  4. Transition `provisioning_status` to `"active"`.
- Schema migrations must first pass on a staging/sandbox tenant before rolling out sequentially to active school tenants with per-tenant migration logging.

---

## 11. Feature Configuration Rules

- **Configuration** controls presentation and workflow behavior (`theme_config`, `timings`, navigation visibility, custom `CrmStages`, `institution_content`).
- **Capability (`enabled_modules`)** controls whether an optional or paid module is enabled for a tenant.
- Hiding a navigation link must never delete underlying data, alter `school_type`, or weaken server-side API authorization.

---

## 12. Product Development Phases

1. **Phase 1 — Control Plane & Isolated Tenant Foundation:** Split Prisma 8 Control Plane and Tenant contracts, tenant client LRU resolver, automated school onboarding/provisioning, `SchoolType` setup, and domain/slug routing.
2. **Phase 2 — Website CMS Completion:** Complete all common CMS modules (`Programs`, `Faculty`, `Achievements`, `GalleryItems`, `Notices`, `DisclosureDocs`, `TcRecords`, `institution_content`), direct `is_published` toggles, and public website rendering.
3. **Phase 3 — Admission CRM Completion:** Complete configurable `CrmStages`, public form intake with `idempotency_key`, institution-wide listing with filter tabs (`Assigned to Me`, `Unassigned`, `All`), lead assignment, append-only `EnquiryLogs`, and reports.
4. **Phase 4 — Stabilization, Security & RBAC Expansion:** Cross-tenant security test suite, input validation hardening, automated tenant backup/migration runners, and optional `principal`/`receptionist` role rollout.
5. **Phase 5 — Cloud-First ERP Expansion:** Introduce `Branches`, `AcademicYears`, `Students`, `Guardians`, Decoupled Fee Engine, Daily Attendance, targeted offline queue (strictly for Attendance and Cash/Cheque Fees), and 1-to-1 CRM-to-Student handoff.

---

## 13. Code Review Rules

Every code review finding must be classified into one of four categories:

1. **Confirmed Bug:** Violates an established rule in this specification (e.g., `is_published = false` record returned on public route, follow-up log overwriting history).
2. **Security Issue:** Violates authentication, `ROLE_PERMISSIONS` authorization, or tenant isolation boundaries (e.g., `school_admin` modifying `school_type`, `cms_manager` reading CRM API, client-spoofed tenant routing).
3. **Unaddressed Edge Case (Product Decision):** Rare workflow edge case not explicitly covered above (must not be logged as a confirmed bug until decided).
4. **Future-Phase Feature:** Belongs to Phase 4 or Phase 5 (not a v1.1 defect unless it blocks current functionality).

**Required Finding Format:** Classification | Severity | Exact File & Line | Expected Behavior | Actual Behavior | Reproduction Steps | Impact | Minimal Recommended Fix.

---

## 14. Acceptance Criteria (v1.1 Release Sign-Off)

- Every institution resolves cleanly to its isolated tenant database/schema via `custom_domain`/`slug` (public) or session `school_id` (admin).
- All 3 `SchoolType` categories operate with all common CMS modules available, and `school_type` edits are blocked for everyone except `super_admin`.
- `is_published = false` records never appear in any public route or public API response.
- `cms_manager` can publish and unpublish CMS records directly without approval queues, and receives `403 Forbidden` on all CRM endpoints.
- `crm_manager` can view all institution enquiries with `Assigned to Me`, `Unassigned`, and `All` filter tabs, cannot mutate CMS records, and cannot mutate `CrmStages`.
- Public enquiry submissions deduplicate reliably via `idempotency_key` and never leak CRM data publicly.
- `EnquiryLogs` remain strictly append-only and transactionally sync `next_follow_up_at` and `stage_id` on `AdmissionEnquiries`.
- All authorization checks execute via the central `ROLE_PERMISSIONS` helper on the server.
- Automated tenant provisioning and fleet migrations run reproducibly from a clean state without manual database edits.
