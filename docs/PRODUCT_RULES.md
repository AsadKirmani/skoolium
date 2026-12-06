# School CMS & Admission CRM — Product Rules & Requirements

- **Document Version:** 1.0 (Final)
- **Status:** Locked v1.0 Baseline
- **Product Type:** Multi-tenant School Website CMS + Admission CRM

---

## 1. Product Overview
A multi-tenant platform enabling educational institutions to manage their public-facing websites and admission enquiries from a centralized admin system.

**Primary Modules:**
1. **Website CMS** — Manages public website content and pages.
2. **Admission CRM** — Manages prospective students, enquiries, follow-ups, and admission workflows.

### 1.1 Supported Institution Categories
- **Preschool**
- **K-12 School**
- **College**

### 1.2 Design Principles
- Common functionality remains common across all institution categories.
- Institution-specific differences are handled through configuration and data models, not duplicated apps.
- Roles and permissions follow responsibilities, not arbitrary UI sections.
- Tenant data must remain strictly isolated.
- Features must not become configurable merely because configurability is technically possible.
- Product requirements govern implementation and code reviews.

---

## 2. Product Scope

### 2.1 v1.0 Scope
**Website CMS:** Home, About, Gallery, Notices/Announcements, Facilities/Campus Life, Contact & Map, Admissions, Category-aware Academics/Programs, Faculty, Public Enquiry Forms, and Module-level Navigation.

**Admission CRM:** Enquiry capture (category-aware), Enquiry listing & filters, Lead assignment, Pipeline stages, Follow-up logs & reminders, Communication history, and CSV export.

### 2.2 Out of Scope (Future ERP Phase)
Student Information System (SIS), Attendance, Fees, Examinations, Timetable, Staff/HR/Payroll, Transport tracking, Hostel management, and Library management. These must not be treated as v1.0 requirements.

---

## 3. Institution Categories

- **Preschool:** Age groups & age eligibility calculator, early learning programs, play-based curriculum, daycare timings/details, safety/CCTV policy, parent testimonials, trial class enquiry.
- **K-12 School:** Classes/grades, board & affiliation details, curriculum overview, academic calendar/handbook, transport routes, facilities, clubs/houses, mandatory disclosure, TC verification.
- **College:** Courses/degrees, departments, faculty, NAAC/NIRF accreditation, placements & recruiters, scholarships, research highlights, committees, qualification & entrance score enquiry.

### Category Rules
1. Every institution must have a defined `schoolType` (`preschool`, `k12`, `college`).
2. Category-specific content must use structured, server-validated schemas.
3. Common CMS modules must not be disabled solely because of institution category.
4. Category-specific fields must not appear in unrelated institution types.
5. Only **Platform Super Admin** may change an institution's category after setup.
6. Changing a category must preserve existing `institutionContent` without silent deletion.

---

## 4. Common vs. Optional Modules

### 4.1 Common Modules (Available to All Categories)
`Home`, `About`, `Gallery`, `Notices`, `Contact`, `Admissions`, `Academics / Programs`, `Faculty`, `Campus Life / Facilities`.

- Common modules do not require category-specific capability toggles.
- Navigation visibility is configured **per module** in v1.0.
- Hiding a module from navigation must not delete its underlying data.
- Empty modules must not show misleading placeholder data on public pages.

### 4.2 Optional Modules (v1.0)
Only three modules are optional/toggleable in v1.0:
1. **TC Verification** (`tcVerification`)
2. **Mandatory Disclosure** (`mandatoryDisclosure` — K-12)
3. **Achievements / Toppers** (`achievements`)

*(Alumni portal, Online payments, Hostel, Transport tracking, and Custom Pages are deferred to future releases.)*

---

## 5. Website Content & Public Rules
- **Ownership:** Each institution owns its content; cross-tenant read/write is strictly forbidden.
- **Lifecycle:** Direct `Draft` / `Published` toggles (no multi-step approval workflow in v1.0). Draft content must never appear on public routes.
- **Gallery:** Common across all categories; supports image upload/URL, categories, metadata, publish/unpublish toggle, and deletion.
- **Public APIs:** Must expose only published, intentionally public data; never leak private admin data or raw document URLs (e.g., TC PDFs) on public endpoints. All public forms must be server-validated and rate-limited.

---

## 6. Admission CRM Rules

### 6.1 Pipeline Stages (v1.0 Default)
6 default stages per institution:
1. `New Enquiry`
2. `Contacted`
3. `Campus Visit`
4. `Interaction / Test`
5. `Admitted` (final)
6. `Lost` (final)

### 6.2 Ownership & Visibility
- Every enquiry belongs to one institution and may be assigned to an authorized CRM staff member.
- **Visibility:** All authorized CRM staff within an institution can view all institution leads, with an **"Assigned to Me"** filter for daily focus.
- **Assignment:** Restricted to `school_admin` and `counselor`. `clerk` (Receptionist) cannot assign leads.

### 6.3 Follow-up Records
- Must capture enquiry reference, staff member, action/method (`note`, `call`, `whatsapp`, `visit`, `follow_up`, `stage_change`), timestamp, remark, and optional `nextFollowUpAt`.
- Follow-up history is append-only and must never be silently overwritten.

### 6.4 Privacy
- Restricted to authenticated CRM roles; never exposed via public APIs.
- Sensitive identifiers (e.g., TC numbers, admission numbers, phone numbers) must not be passed in URL query strings.
- Exports (CSV) are restricted to authorized roles (`school_admin`).

---

## 7. Roles & Authorization (v1.0)

| Role | CMS Access | CRM Access | Notes |
|---|---|---|---|
| **Platform Super Admin** (`super_admin`) | Platform-level control | Platform-level control | Manages tenants, categories, platform config |
| **School Admin / Principal** (`school_admin`) | Full institution control | Full institution control | Unified Owner/Principal/Admin role in v1.0 |
| **Admissions Counselor** (`counselor`) | No default access | Full lead workflow + assignment | Manages enquiries, stages, follow-ups, assignment |
| **Receptionist / Clerk** (`clerk`) | No default access | Limited enquiry workflow | Create enquiries, view leads, log basic follow-ups (no assignment/export) |

### Authorization Rules
1. All permissions must be enforced server-side (`requireSchoolAuth`). Hiding UI controls is not authorization.
2. Role assignments are strictly scoped to a single institution (except `super_admin`).
3. Platform-level permissions must never leak to school-level users.

---

## 8. Multi-Tenant Isolation & Data Integrity
1. Tenant identity (`schoolId`) for admin routes must always come from the verified server session—never from client-submitted payloads.
2. Public routes must resolve tenant identity from domain/subdomain and scope all queries to that `schoolId`.
3. Related records (e.g., `stageId`, `enquiryId`, `assignedTo`) must belong to the same `schoolId`.
4. Multi-step writes (e.g., lead creation + initial log) must run inside database transactions.
5. Public enquiry submissions must enforce idempotency to prevent duplicate leads.

---

## 9. Code Review Rules
Every code review finding must be classified as one of:
- **Confirmed Bug:** Violates an established rule in this document or produces incorrect behavior.
- **Security Issue:** Violates an auth, tenant-isolation, rate-limit, or data-exposure boundary.
- **Product Decision:** Behavior not yet defined in this document (not a confirmed bug).
- **Future-Phase Feature:** Belongs to Section 2.2 (not a v1.0 defect).

Each finding must include: Classification, Severity (`P1`/`P2`/`P3`), File & Location, Expected vs. Actual Behavior, Impact, and Minimal Recommended Fix.

---

## 10. Confirmed v1.0 Decisions Log
1. **Enquiry statuses:** 6 default stages (`New Enquiry` → `Lost`).
2. **Publishing approval:** None in v1.0 (direct Draft/Published toggle).
3. **Principal vs. School Admin:** Unified under `school_admin` in v1.0.
4. **Clerk/Receptionist assignment:** Disabled; only `school_admin` and `counselor` can assign leads.
5. **CRM visibility:** All institution CRM staff see all leads + "Assigned to Me" filter.
6. **Optional modules:** Only `tcVerification`, `mandatoryDisclosure`, and `achievements`.
7. **Category changes:** Super Admin only; existing `institutionContent` preserved.
8. **Navigation visibility:** Per module in v1.0.