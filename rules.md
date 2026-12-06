# School CMS & Admission CRM
## Product Rules & Requirements Document

**Document version:** 1.0  
**Status:** Product baseline — proposed rules pending implementation verification  
**Product type:** Multi-tenant School Website CMS + Admission CRM

---

## 1. Product Overview

The product is a multi-tenant platform that enables educational institutions to manage their public-facing websites and admission enquiries from a centralized admin system.

The product consists of two primary modules:

1. **Website CMS** — manages public website content and pages.
2. **Admission CRM** — manages prospective students, enquiries, follow-ups and admission workflows.

The platform must support different institution categories without duplicating the entire application for each category.

### 1.1 Supported institution categories

- Preschool
- K-12 School
- College

Each institution belongs to a category that influences category-specific content structures and academic information.

The category must not unnecessarily restrict common website functionality.

### 1.2 Product design principles

- Common functionality must remain common across institution categories.
- Institution-specific differences must be handled through configuration and data models where practical.
- Roles and permissions must follow responsibilities, not arbitrary UI sections.
- Tenant data must remain isolated.
- A feature must not become configurable merely because configurability is technically possible.
- Product requirements must be established before implementation and code review.

---

## 2. Product Scope

### 2.1 Current product scope

#### Website CMS

The CMS manages the public website of each institution.

It includes:

- Website pages
- About the institution
- Gallery
- News and announcements
- Events
- Facilities
- Contact information
- Admission information
- Academic information
- Website navigation
- Public enquiry forms

#### Admission CRM

The CRM manages admission-related enquiries and prospects.

It includes:

- Enquiry capture
- Enquiry listing
- Lead assignment
- Lead status
- Follow-up records
- Communication history
- Admission pipeline
- Enquiry reports

### 2.2 Future expansion

The following belong to a future ERP or institutional operations phase unless explicitly approved for the current release:

- Student information system
- Attendance management
- Fee management
- Examination management
- Timetable management
- Staff management
- Transport management
- Hostel management
- Library management
- Payroll

These features must not be treated as current requirements merely because the platform may support them in the future.

---

## 3. Institution Categories

The institution category determines the structure of category-specific content.

### 3.1 Preschool

Preschool-specific content may include:

- Age groups
- Early learning programs
- Play-based learning
- Daycare
- Activity programs
- Child development information

### 3.2 K-12 School

K-12-specific content may include:

- Classes and grades
- Academic stages
- Subjects
- Boards and curriculum
- School-level academic information

### 3.3 College

College-specific content may include:

- Courses
- Degrees
- Departments
- Faculty
- Programs
- Placements
- College-level academic information

### 3.4 Category rules

1. Every institution must have an institution category.
2. Category-specific content must use an appropriate data structure.
3. Common CMS modules must not be disabled solely because of institution category.
4. Category-specific fields must not unnecessarily appear in unrelated institution types.
5. Changing an institution category must not silently delete existing content.
6. Category changes must be validated against existing data and supported migration behavior.

---

## 4. Common Website CMS Modules

The following modules are considered common website functionality across Preschool, K-12 and College.

| Module | Purpose |
|---|---|
| Home | Public landing page |
| About | Institution information |
| Gallery | Photos and visual content |
| News | News and announcements |
| Events | Institutional events |
| Facilities | Campus and facilities information |
| Contact | Contact details and location |
| Admissions | Admission information |
| Academics | Category-aware academic content |
| Pages | Custom website pages |

### 4.1 Common module rules

1. Common modules must be available to every supported institution category.
2. Common modules must not require category-specific capability toggles.
3. A school may choose not to display a module in its public navigation.
4. Hiding a module from navigation must not automatically delete its content.
5. Empty modules must not display misleading placeholder content on the public website.
6. Common modules may have institution-specific content, but their underlying availability remains common.

### 4.2 Optional functionality

Some functionality may be optional because it is not relevant to every institution.

Examples:

- Online fee payment
- Alumni portal
- Hostel information
- Transport tracking
- Placement portal
- Online application payment

Optional functionality must have a clear business justification.

A capability toggle must not be introduced simply to make a common module appear more flexible.

---

## 5. Website Content Rules

### 5.1 Content ownership

Each institution owns its website content.

Content created by one institution must not be visible or editable by another institution.

### 5.2 Content lifecycle

The CMS should support the following content lifecycle where applicable:

- Draft
- Published
- Archived

Draft content must not be publicly accessible through normal public website routes.

Published content must be visible according to the institution's public website configuration.

Archived content must not appear in normal public listings.

### 5.3 Gallery rules

Gallery is a common CMS module.

The system must support:

- Uploading gallery images
- Organizing images into albums or categories
- Editing image metadata
- Publishing and unpublishing images
- Removing images
- Displaying published images on the public website

Gallery availability must not depend on whether the institution is a Preschool, K-12 School or College.

### 5.4 Public website rules

1. Public website visitors do not require an admin account.
2. Public pages must expose only published and intentionally public content.
3. Private administrative information must never be included in public API responses.
4. Public forms must validate submitted data.
5. Public content must be scoped to the correct institution.

---

## 6. Admission CRM Rules

### 6.1 Enquiry lifecycle

An enquiry represents a prospective student or admission interest.

The CRM should support a configurable or predefined lifecycle such as:

- New
- Contacted
- Follow-up
- Interested
- Application Started
- Application Submitted
- Admitted
- Rejected
- Closed

The exact final status list must be confirmed before implementation.

### 6.2 Enquiry ownership

Every enquiry belongs to one institution.

An enquiry may be assigned to an authorized staff member.

The assigned staff member may manage the enquiry according to their permissions.

### 6.3 Follow-up records

Follow-up records should capture:

- Enquiry reference
- Staff member
- Follow-up date
- Communication method
- Notes
- Next follow-up date, where applicable

Follow-up history should not be silently overwritten when a new follow-up is added.

### 6.4 Enquiry privacy

Admission enquiries may contain personal information.

The system must:

- Restrict access to authorized CRM users.
- Avoid exposing enquiry details through public APIs.
- Avoid unnecessarily placing sensitive identifiers in URLs.
- Validate access to every enquiry record.
- Restrict exports to authorized roles.

---

## 7. Roles and Responsibilities

The following is the proposed initial role model. Final permissions must be verified against the product's actual workflows.

### 7.1 Platform Super Admin

Responsible for platform-level administration.

Proposed responsibilities:

- Manage institutions
- Manage institution categories
- Manage platform configuration
- Manage platform-level users
- Access platform-wide operational information
- Troubleshoot tenant-level issues

Platform Super Admin is not an ordinary school employee role.

### 7.2 School Owner / School Admin

Responsible for managing one institution.

Proposed responsibilities:

- Manage institution profile
- Manage school users
- Manage role assignments
- Manage website content
- Manage admission CRM
- View institution-level reports
- Configure institution settings

### 7.3 Principal

Responsible for institutional oversight.

Proposed responsibilities:

- View institution website content
- Manage or approve relevant content
- View admission enquiries
- View admission reports
- Monitor admission activity

Principal permissions should be based on actual institutional workflow, not automatically assumed to be identical to School Admin.

### 7.4 Website Content Manager

Responsible for public website content.

Proposed responsibilities:

- Create and edit pages
- Manage gallery
- Manage news
- Manage events
- Manage facilities
- Manage academic website content
- Publish content if explicitly permitted

Website Content Manager must not automatically receive access to private admission CRM records.

### 7.5 Admissions Officer

Responsible for admission enquiries and prospects.

Proposed responsibilities:

- View authorized enquiries
- Create and update enquiries
- Assign enquiries, if permitted
- Add follow-up records
- Update enquiry status
- View admission pipeline

Admissions Officer must not automatically receive permission to modify public website content.

### 7.6 Receptionist

Responsible for initial enquiry handling.

Proposed responsibilities:

- Create enquiries
- View enquiries within the assigned scope
- Record calls and visits
- Add basic follow-up information

Receptionist permissions should be narrower than those of an Admissions Officer unless the institution explicitly grants additional access.

### 7.7 Future roles

The following roles may be introduced when the corresponding ERP modules are implemented:

- Teacher
- Student
- Parent
- Accountant
- Librarian
- Transport Manager
- HR Manager

These roles are not required merely for the current CMS and CRM scope.

---

## 8. Authorization and Permission Rules

### 8.1 Role-based access control

The application must use role-based access control.

A role represents a set of permissions.

Permissions represent specific actions.

Examples:

- `cms.pages.view`
- `cms.pages.create`
- `cms.pages.edit`
- `cms.pages.publish`
- `cms.gallery.upload`
- `cms.gallery.delete`
- `crm.leads.view`
- `crm.leads.create`
- `crm.leads.assign`
- `crm.leads.update`
- `crm.leads.export`

### 8.2 Permission rules

1. Permissions must be enforced on the server.
2. Hiding a UI button is not sufficient authorization.
3. API routes must verify authentication and authorization.
4. Users must not access resources outside their permitted scope.
5. Permissions must be checked for the requested action, not only for the module.
6. Role assignments must be scoped to the correct institution.
7. Platform-level permissions must not be accidentally granted to school-level users.

### 8.3 Proposed initial access matrix

| Role | CMS | CRM |
|---|---|---|
| Platform Super Admin | Platform-level control | Platform-level control |
| School Owner / Admin | Full institution control | Full institution control |
| Principal | Institution-level content access | Institution-level oversight |
| Website Content Manager | Content management | No default access |
| Admissions Officer | No default access | Admission workflow |
| Receptionist | No default access | Limited enquiry workflow |

This matrix is a baseline, not a substitute for defining individual permissions.

---

## 9. Multi-Tenant Data Isolation

The platform is multi-tenant.

Each institution represents a tenant.

### 9.1 Tenant ownership

Institution-owned records must be associated with the correct institution.

Examples:

- Pages
- Gallery images
- News
- Events
- Enquiries
- Follow-ups
- Institution users
- Academic content

### 9.2 Tenant isolation rules

1. A user from Institution A must not access Institution B's private data.
2. Tenant identity must be derived from trusted server-side context.
3. Client-submitted tenant IDs must not be trusted without authorization checks.
4. Database queries must enforce tenant scope.
5. Related records must belong to the same tenant where required.
6. Public website routes must resolve content for the correct institution.
7. Tenant isolation must be tested at API and database levels.

---

## 10. Data Integrity Rules

The system must preserve valid relationships between records.

Examples:

- An enquiry belongs to an institution.
- A follow-up belongs to an enquiry.
- An enquiry assignment belongs to an authorized staff member.
- A gallery image belongs to an institution.
- A CMS page belongs to an institution.

The system must prevent:

- Invalid foreign-key relationships
- Cross-tenant relationships
- Duplicate records where uniqueness is required
- Silent overwriting of important history
- Partial operations that leave inconsistent data

Where an operation involves multiple related database changes, transaction handling should be considered.

---

## 11. Feature Configuration Rules

### 11.1 Configuration versus capability

Configuration changes how a feature behaves.

Capability determines whether a feature is available at all.

These must not be treated as interchangeable.

### 11.2 Common modules

Common CMS modules must not use institution-category capability toggles.

Examples:

- Gallery
- News
- Events
- About
- Contact
- Facilities

### 11.3 Optional modules

Optional modules may use capability configuration when the business requirement supports it.

Examples:

- Alumni portal
- Online payments
- Hostel management
- Transport tracking

### 11.4 Navigation visibility

Navigation visibility is a presentation decision.

Hiding a navigation item must not:

- Delete the module's data
- Change institution category
- Modify user permissions
- Disable unrelated APIs

---

## 12. Product Development Phases

The following sequence reflects the proposed development direction.

### Phase 1 — Institution Architecture

Establish:

- Institution categories
- Common and category-specific content models
- Tenant ownership
- Category-aware academic structures

### Phase 2 — Website CMS

Complete:

- Common website modules
- Content lifecycle
- Public website rendering
- Navigation and page management

### Phase 3 — Admission CRM

Complete:

- Enquiry workflow
- Assignment
- Follow-ups
- Admission statuses
- Reports

### Phase 4 — CRM Completion and Stabilization

Verify:

- Role permissions
- Tenant isolation
- Data integrity
- Validation
- Error handling
- Security
- Operational reliability

### Phase 5 — Advanced Operations

Consider ERP and advanced institutional features after the core CMS and CRM are stable.

---

## 13. Code Review Rules

Code review must be based on established product requirements.

### 13.1 Confirmed bug

A confirmed bug exists when implementation violates an established requirement or produces incorrect behavior.

Examples:

- A user accesses another institution's private enquiry.
- An unauthorized user publishes website content.
- A published page does not appear as expected.
- A follow-up is saved against the wrong enquiry.

### 13.2 Security issue

A security issue exists when implementation violates a security boundary.

Examples:

- Missing server-side authorization
- Cross-tenant data access
- Sensitive data exposure
- Unauthorized record modification

### 13.3 Product decision

A product decision is required when expected behavior has not yet been established.

Examples:

- Should Gallery be hideable from navigation?
- Should Principal have permission to publish content?
- Should enquiries be assigned automatically?

These must not be reported as confirmed bugs until the expected behavior is decided.

### 13.4 Future-phase feature

A feature belonging to a future phase is not a current defect unless it blocks an existing requirement.

### 13.5 Review finding format

Every review finding should include:

- Classification
- Severity
- Exact file and code location
- Expected behavior
- Actual behavior
- Reproduction scenario
- Impact
- Minimal recommended fix

Reviewers must distinguish between confirmed defects, potential risks and unresolved product decisions.

---

## 14. Acceptance Criteria

The product baseline is considered correctly implemented when:

- Institution categories are supported.
- Common CMS modules are available across all categories.
- Category-specific content uses appropriate data structures.
- Users can access only permitted modules and actions.
- Institution data is isolated.
- Public pages expose only intended public content.
- Admission enquiries follow the defined workflow.
- Content and enquiry records preserve data integrity.
- Optional functionality has a documented business reason.
- Code review findings are traceable to product requirements.

---

## 15. Decisions Requiring Final Confirmation

The following decisions must be finalized before treating this document as a complete implementation specification:

1. Exact admission enquiry statuses.
2. Whether content publishing requires approval.
3. Whether Principal and School Admin permissions differ.
4. Whether Receptionist can assign enquiries.
5. Whether CRM records are visible to all authorized CRM staff or only assigned staff.
6. Which optional modules will be included in the current release.
7. Whether institution category can be changed after setup.
8. Whether navigation visibility is configurable per module or per page.

Until these decisions are confirmed, implementation should follow the proposed baseline without treating unresolved details as immutable requirements.

---

**End of document**