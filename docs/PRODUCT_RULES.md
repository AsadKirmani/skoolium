# School CMS & Admission CRM — Product Rules & Requirements

- **Document Version:** 1.1 — Code-Aligned Baseline
- **Previous Version:** 1.0 (Locked v1.0 Baseline)
- **Status:** v1.0 Product Scope — Role and Implementation Alignment
- **Product Type:** Multi-tenant School Website CMS + Admission CRM

---

## 1. Product Overview

A multi-tenant platform enabling educational institutions to manage their public-facing websites and admission enquiries from a centralized admin system.

**Primary Modules:**

1. **Website CMS** — Manages public website content and pages.
2. **Admission CRM** — Manages prospective students, enquiries, follow-ups, assignments, and admission workflows.

### 1.1 Supported Institution Categories

- Preschool
- K-12 School
- College

### 1.2 Design Principles

- Common functionality remains common across all institution categories.
- Institution-specific differences are handled through configuration and data models, not duplicated applications.
- Roles and permissions follow responsibilities.
- Tenant data must remain strictly isolated.
- Features must not become configurable merely because configurability is technically possible.
- Product requirements govern implementation and code reviews.
- Frontend visibility is not a substitute for server-side authorization.
- Existing institution content must be preserved when updating category-specific content.

---

## 2. Product Scope

### 2.1 v1.0 Scope

**Website CMS:**

- Home
- About
- Gallery
- Notices / Announcements
- Facilities / Campus Life
- Contact & Map
- Admissions
- Category-aware Academics / Programs
- Faculty
- Public Enquiry Forms
- Module-level Navigation
- Institution settings and theme customization

**Admission CRM:**

- Public and admin enquiry capture
- Category-aware enquiry fields
- Enquiry listing and filters
- Lead assignment
- Six default pipeline stages
- Follow-up logs and reminders
- Communication history
- CSV export
- Assigned to Me filter
- Due Today and Overdue filters

### 2.2 Out of Scope — Future ERP Phase

- Student Information System (SIS)
- Attendance
- Fees management
- Examinations
- Timetable
- Staff / HR / Payroll
- Transport tracking
- Hostel management
- Library management

These must not be treated as v1.0 requirements.

---

## 3. Institution Categories

Every institution must have a defined `schoolType`:

- `preschool`
- `k12`
- `college`

### 3.1 Preschool

Category-aware content includes:

- Age groups and age eligibility
- Early learning programs
- Play-based curriculum
- Daycare timings and details
- Safety / CCTV policy
- Parent testimonials
- Trial class enquiry fields

### 3.2 K-12 School

Category-aware content includes:

- Classes / grades
- Board and affiliation details
- Curriculum overview
- Academic calendar / handbook
- Transport routes
- Facilities
- Clubs / houses
- Mandatory disclosure
- TC verification

### 3.3 College

Category-aware content includes:

- Courses / degrees
- Departments
- Faculty
- NAAC / NIRF accreditation
- Placements and recruiters
- Scholarships
- Research highlights
- Committees
- Qualification and entrance score enquiry fields

### 3.4 Category Rules

1. Every institution must have a defined `schoolType`.
2. Category-specific content must use structured, server-validated schemas.
3. Common CMS functionality must not be disabled solely because of institution category.
4. Category-specific fields must not appear in unrelated institution types.
5. Only Platform Super Admin may change an institution's category after setup.
6. Changing a category must preserve existing `institutionContent`.
7. Category changes must not silently delete previously stored content.

---

## 4. Common vs. Optional Modules

### 4.1 Common Modules

Common functionality is available across all institution categories.

**Common CMS functionality:**

- Home
- About
- Gallery
- Notices
- Contact
- Admissions
- Academics / Programs
- Faculty
- Campus Life / Facilities

**Common platform capabilities:**

- Admission CRM
- Programs
- Faculty
- Campus Life

In the current implementation, `admissionCrm`, `programs`, `faculty`, and `campusLife` are treated as common capabilities by `lib/institution-capabilities.ts`.

These common capabilities are not category-specific optional toggles.

### 4.2 Optional Modules — v1.0

Only three modules are optional / toggleable:

1. TC Verification — `tcVerification`
2. Mandatory Disclosure — `mandatoryDisclosure`
3. Achievements / Toppers — `achievements`

Category availability:

| Module               | Preschool   | K-12      | College     |
| -------------------- | ----------- | --------- | ----------- |
| TC Verification      | Unavailable | Available | Unavailable |
| Mandatory Disclosure | Unavailable | Available | Unavailable |
| Achievements         | Available   | Available | Available   |

Default states are determined by `getDefaultEnabledModules()` in `lib/institution-capabilities.ts`.

### 4.3 Deferred Modules

The following are not v1.0 optional modules:

- Alumni Portal
- Online Payments
- Hostel
- Transport Tracking
- Custom Pages
- Video Gallery

They must not be presented as active v1.0 capabilities.

### 4.4 Navigation Visibility

Navigation visibility is configured per module.

Hiding a module from navigation must not delete its underlying data.

Empty modules must not display misleading placeholder content on public pages.

---

## 5. Website Content & Public Rules

### 5.1 Ownership

Each institution owns its content.

Cross-tenant read and write access is strictly forbidden.

### 5.2 Content Lifecycle

- Direct Draft / Published toggles.
- No multi-step publishing approval workflow in v1.0.
- Draft content must never appear on public routes.
- Only intentionally public and published content may be returned by public endpoints.

### 5.3 Gallery

Gallery is common across all categories.

It supports:

- Image upload / URL
- Categories
- Metadata
- Publish / Unpublish
- Deletion

### 5.4 Public APIs

- Expose only published, intentionally public data.
- Never expose private admin data.
- Never expose raw private document URLs, including TC PDFs.
- Validate public form submissions on the server.
- Apply rate limiting to public forms.
- Resolve tenant identity from the public domain / subdomain.
- Scope every tenant query to the resolved institution.

---

## 6. Admission CRM Rules

### 6.1 Pipeline Stages

Every newly created institution receives six default CRM stages:

1. `New Enquiry`
2. `Contacted`
3. `Campus Visit`
4. `Interaction / Test`
5. `Admitted` — Final
6. `Lost` — Final

These stages are initialized during institution creation.

### 6.2 CRM Visibility

- All authorized CRM users within an institution can view all institution leads.
- Lead visibility is not restricted to the assigned staff member.
- The CRM provides an `Assigned to Me` filter.
- Additional operational filters include `Due Today` and `Overdue`.
- Every CRM query must be scoped to the authenticated user's institution.

### 6.3 Lead Assignment

Lead assignment is available to:

- `school_admin`
- `crm_manager`

Assignment targets must be active, authorized CRM staff members belonging to the same institution.

`cms_manager` does not have CRM assignment access.

### 6.4 Follow-up Records

Follow-up history is append-only.

Each follow-up record captures:

- Enquiry reference
- Institution reference
- Staff member, where applicable
- Action / method
- Timestamp
- Remark
- Optional `nextFollowUpAt`

Supported manual actions include:

- `note`
- `call`
- `whatsapp`
- `visit`
- `follow_up`
- `stage_change`

System-generated records may also use the `created` action.

Follow-up history must never be silently overwritten.

Updating a lead's stage, assignment, or next follow-up must create the corresponding activity record where applicable.

### 6.5 Enquiry Capture

Public enquiry forms support category-aware fields.

- Preschool: Child DOB and trial class details.
- K-12: Previous school details.
- College: Last qualification and entrance score.

Public enquiry submission uses an institution-scoped idempotency key to prevent duplicate submissions.

Lead creation and initial activity logging must run inside a database transaction.

### 6.6 Privacy

- CRM records are restricted to authenticated CRM roles.
- CRM data must never be exposed through public APIs.
- Sensitive identifiers must not be passed in URL query strings.
- Phone numbers and other personal data must be handled carefully.
- CSV export is restricted to `school_admin`.
- CSV export must be rate-limited and protected against formula injection.

---

## 7. Roles & Authorization — v1.0

There are exactly three school-level roles.

The Platform Super Admin is a separate platform-level role.

### 7.1 Platform Super Admin

Role identifier: `super_admin`

Responsibilities:

- Create and manage institutions.
- Activate / deactivate institutions.
- Change institution category after setup.
- Manage platform-level configuration.
- Manage tenant-level provisioning.

Platform Super Admin must not be treated as a school-level user.

### 7.2 School Admin / Principal

Role identifier: `school_admin`

Responsibilities:

- Full institution-level CMS access.
- Full institution-level CRM access.
- View all institution enquiries.
- Create enquiries.
- Update pipeline stages.
- Assign and reassign leads.
- Log follow-ups.
- Export CRM data to CSV.
- Manage institution settings.
- Manage institution appearance and theme.
- Manage CMS content and institution configuration.

This is the unified institution owner / principal / administrator role in v1.0.

### 7.3 CMS Manager

Role identifier: `cms_manager`

Responsibilities:

- Manage institution website content.
- Manage CMS records and publishing.
- Access permitted CMS modules.
- Upload CMS-related assets.
- Maintain public website information.

Restrictions:

- No Admission CRM access.
- No lead assignment.
- No CRM CSV export.
- No institution-level settings or platform management.

Some destructive or configuration-sensitive CMS actions may remain restricted to `school_admin`, according to the existing component-level permissions.

### 7.4 CRM Manager / Admissions Counselor

Role identifier: `crm_manager`

Responsibilities:

- Access the Admission CRM.
- View all institution enquiries.
- Create enquiries.
- Update lead pipeline stages.
- Assign and reassign leads.
- Log follow-ups.
- View communication / activity history.
- Use Assigned to Me, Due Today and Overdue filters.

Restrictions:

- No default CMS access.
- No institution settings access.
- No CRM CSV export.
- No platform-level management.

### 7.5 Role Permission Matrix

| Capability                  | super_admin | school_admin | cms_manager | crm_manager |
| --------------------------- | ----------: | -----------: | ----------: | ----------: |
| Platform management         |         Yes |           No |          No |          No |
| Change institution category |         Yes |           No |          No |          No |
| Institution CMS             |          No |          Yes |         Yes |          No |
| Institution CRM             |          No |          Yes |          No |         Yes |
| View all institution leads  |          No |          Yes |          No |         Yes |
| Create enquiry              |          No |          Yes |          No |         Yes |
| Update pipeline stage       |          No |          Yes |          No |         Yes |
| Assign leads                |          No |          Yes |          No |         Yes |
| Follow-up logs              |          No |          Yes |          No |         Yes |
| CSV export                  |          No |          Yes |          No |          No |
| Institution settings        |          No |          Yes |          No |          No |

### 7.6 Authorization Rules

1. All permissions must be enforced server-side through `requireAdmin` / the appropriate authorization guard.
2. Hiding UI controls is not authorization.
3. School-level role assignments must be scoped to one institution.
4. `super_admin` must have no school association.
5. School-level users must have a valid institution association.
6. Platform-level permissions must never leak to school-level users.

The role identifiers in the database and application are:

- `super_admin`
- `school_admin`
- `cms_manager`
- `crm_manager`

Do not use `admin`, `sadmin`, `counselor`, or `clerk` as alternative role identifiers in application authorization.

---

## 8. Multi-Tenant Isolation & Data Integrity

1. Tenant identity (`schoolId`) for admin routes must always come from the verified server session.
2. Client-submitted `schoolId` must never determine the tenant scope.
3. Public routes must resolve tenant identity from the domain / subdomain.
4. All tenant-owned queries must be scoped to the resolved or authenticated `schoolId`.
5. Related records such as `stageId`, `enquiryId`, and `assignedTo` must belong to the same institution.
6. Lead creation and initial log creation must run inside a database transaction.
7. Lead updates and corresponding activity logging must run inside a transaction.
8. Public enquiry submissions must enforce idempotency.
9. Institution category changes must preserve existing `institutionContent`.
10. Private file access must be authorized against the tenant and resource.

---

## 9. Code Review Rules

Every code review finding must be classified as one of:

- **Confirmed Bug:** Violates an established rule or produces incorrect behavior.
- **Security Issue:** Violates an authorization, tenant-isolation, rate-limit, or data-exposure boundary.
- **Product Decision:** Behavior not defined by this document.
- **Future-Phase Feature:** Belongs to Section 2.2 and is not a v1.0 defect.

Each finding must include:

- Classification
- Severity (`P1` / `P2` / `P3`)
- File & Location
- Expected vs. Actual Behavior
- Impact
- Minimal Recommended Fix

Code reviews must distinguish between:

- Requirements that are implemented correctly.
- Requirements that are only partially implemented.
- Confirmed implementation defects.
- Features intentionally deferred to a future phase.

A UI control being hidden does not prove that its underlying API is secure.

---

## 10. Confirmed v1.0 Decisions Log

1. **Institution categories:** Preschool, K-12 and College.
2. **School-level roles:** `school_admin`, `cms_manager`, `crm_manager`.
3. **Platform role:** `super_admin`.
4. **School Admin:** Unified owner / principal / administrator role.
5. **CMS Manager:** CMS responsibilities only; no default CRM access.
6. **CRM Manager:** CRM workflow, including lead assignment.
7. **CRM visibility:** All authorized CRM users can view all institution leads.
8. **Assigned to Me:** Available as an operational CRM filter.
9. **CSV export:** Restricted to `school_admin`.
10. **Pipeline:** Six default stages, with Admitted and Lost as final stages.
11. **Publishing:** Direct Draft / Published toggle; no approval workflow.
12. **Follow-up history:** Append-only activity records.
13. **Transactions:** Multi-step lead creation and activity logging use database transactions.
14. **Public enquiry idempotency:** Institution-scoped duplicate prevention.
15. **Optional modules:** Only `tcVerification`, `mandatoryDisclosure`, and `achievements`.
16. **Common capabilities:** `admissionCrm`, `programs`, `faculty`, and `campusLife`.
17. **Category changes:** Platform Super Admin only; existing content preserved.
18. **Navigation visibility:** Per-module configuration; hiding navigation must not delete content.
19. **Future ERP:** Excluded from v1.0.

---

## 11. Code Alignment Notes — Pending Corrections

The following are implementation findings from the current code review. They are not new product permissions or intentional product decisions.

### 11.1 CMS Manager Role Identifier Mismatch

Some CMS page components check `cms-manager` instead of the actual role identifier `cms_manager`.

Affected files include:

- `app/admin/cms/achievements/page.tsx`
- `app/admin/cms/campus-life/page.tsx`
- `app/admin/cms/disclosure/page.tsx`
- `app/admin/cms/faculty/page.tsx`
- `app/admin/cms/programs/page.tsx`

Expected: `cms_manager` must be recognized consistently.

### 11.2 CMS Manager Action Permissions

Some CMS manager components restrict destructive or management actions to `school_admin`.

Examples include `canDelete` and `canManage` props.

These restrictions must be reviewed and documented consistently. CMS Manager must not accidentally receive institution-level settings or ownership permissions.

### 11.3 Dashboard Authorization

The admin overview is role-aware:

- School Admin receives CMS and CRM summaries.
- CMS Manager receives CMS summaries.
- CRM Manager receives CRM summaries.

Dashboard metrics must not expose data from modules the role cannot access.

### 11.4 Authorization Consistency

All admin API routes, page guards, sidebar visibility and component-level action controls must use the same role identifiers and intended permission matrix.

A permission must not be granted in the UI if the server rejects it, and a hidden UI control must not be the only protection for a restricted operation.

---

**Document Status:** Product scope remains v1.0. Role identifiers and responsibilities are aligned to the current code contract. Items in Section 11 remain implementation corrections, not accepted product behavior.
