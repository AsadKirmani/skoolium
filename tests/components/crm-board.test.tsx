import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import CrmBoard from "@/components/admin/admissions/admissions-board";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const STAGES = [
  { id: "stage-1", name: "New Enquiry", position: 1, isFinal: false },
  { id: "stage-2", name: "Campus Visit", position: 2, isFinal: false },
];

const STAFF = [
  { id: "user-admin", name: "Rajesh Verma", role: "school_admin" },
  { id: "user-crm", name: "Anita Sharma", role: "crm_manager" },
];

const LEAD_1 = {
  id: "lead-1",
  studentName: "Aarav Singh",
  parentName: "Vikram Singh",
  phone: "9876543210",
  classApplyingFor: "Class 6",
  source: "website",
  stageId: "stage-1",
  assignedTo: "user-crm",
  nextFollowUpAt: null,
  notes: "Interested in science stream",
  metadata: { previousSchool: "City Montessori" },
  createdAt: "2026-12-15T08:00:00.000Z",
};

const LEAD_2 = {
  id: "lead-2",
  studentName: "Myra Kapoor",
  parentName: "Neha Kapoor",
  phone: "9811122233",
  classApplyingFor: "Class 3",
  source: "walk_in",
  stageId: "stage-2",
  assignedTo: null,
  nextFollowUpAt: null,
  notes: null,
  metadata: {},
  createdAt: "2026-12-14T10:00:00.000Z",
};

function mockCrmApi(options?: {
  role?: "school_admin" | "crm_manager";
  initialLeads?: (typeof LEAD_1 | typeof LEAD_2)[];
  nextPageLeads?: (typeof LEAD_1 | typeof LEAD_2)[];
  hasMore?: boolean;
}) {
  const role = options?.role ?? "school_admin";
  const initialLeads = options?.initialLeads ?? [LEAD_1];
  const nextPageLeads = options?.nextPageLeads ?? [LEAD_2];
  const hasMore = options?.hasMore ?? false;

  return vi.fn(async (input: RequestInfo | URL) => {
    const rawUrl = typeof input === "string" ? input : input.toString();
    const url = new URL(rawUrl, "http://localhost:3000");

    if (url.pathname === "/api/admin/enquiries") {
      const cursor = url.searchParams.get("cursor");
      const query = (url.searchParams.get("q") ?? "").trim().toLowerCase();

      if (cursor === "cursor-page-2") {
        return {
          ok: true,
          json: async () => ({
            leads: nextPageLeads,
            nextCursor: null,
            hasMore: false,
            stages: STAGES,
            staff: STAFF,
            schoolType: "k12",
            currentUser: { id: "user-admin", role },
          }),
        };
      }

      const filtered = query
        ? initialLeads.filter(
            (l) =>
              l.studentName.toLowerCase().includes(query) ||
              l.parentName.toLowerCase().includes(query) ||
              l.phone.includes(query),
          )
        : initialLeads;

      return {
        ok: true,
        json: async () => ({
          leads: filtered,
          nextCursor: hasMore && !query ? "cursor-page-2" : null,
          hasMore: hasMore && !query,
          stages: STAGES,
          staff: STAFF,
          schoolType: "k12",
          currentUser: { id: "user-admin", role },
        }),
      };
    }

    if (url.pathname.endsWith("/logs")) {
      return {
        ok: true,
        json: async () => ({
          logs: [
            {
              id: "log-1",
              action: "created",
              remark: "Enquiry created via website",
              createdAt: "2026-12-15T08:00:00.000Z",
              actorName: "System",
            },
          ],
          nextCursor: null,
          hasMore: false,
        }),
      };
    }

    return {
      ok: false,
      json: async () => ({ error: `Unhandled mock URL: ${url.pathname}` }),
    };
  });
}

describe("CrmBoard", () => {
  it("renders empty state when no enquiries exist", async () => {
    vi.stubGlobal("fetch", mockCrmApi({ initialLeads: [] }));

    render(<CrmBoard />);

    expect(
      await screen.findByText("No admission enquiries yet"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add First Enquiry" }),
    ).toBeInTheDocument();
  });

  it("shows Export CSV button only for school_admin and hides it for crm_manager", async () => {
    vi.stubGlobal("fetch", mockCrmApi({ role: "school_admin" }));
    const { unmount } = render(<CrmBoard />);

    expect(await screen.findByText("Aarav Singh")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Export CSV" }),
    ).toBeInTheDocument();

    unmount();

    vi.stubGlobal("fetch", mockCrmApi({ role: "crm_manager" }));
    render(<CrmBoard />);

    expect(await screen.findByText("Aarav Singh")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Export CSV" }),
    ).not.toBeInTheDocument();
  });

  it("filters leads by search query and resets filters cleanly", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", mockCrmApi({ initialLeads: [LEAD_1, LEAD_2] }));

    render(<CrmBoard />);

    expect(await screen.findByText("Aarav Singh")).toBeInTheDocument();
    expect(screen.getByText("Myra Kapoor")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search/i);
    await user.type(searchInput, "NonExistentStudent");

    expect(
      await screen.findByText("No matching enquiries"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset Filters" }));

    expect(await screen.findByText("Aarav Singh")).toBeInTheDocument();
    expect(screen.getByText("Myra Kapoor")).toBeInTheDocument();
  });

  it("loads next cursor page when Load More Enquiries is clicked", async () => {
    const user = userEvent.setup();
    const fetchMock = mockCrmApi({
      initialLeads: [LEAD_1],
      nextPageLeads: [LEAD_2],
      hasMore: true,
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<CrmBoard />);

    expect(await screen.findByText("Aarav Singh")).toBeInTheDocument();
    expect(screen.queryByText("Myra Kapoor")).not.toBeInTheDocument();

    const loadMoreBtn = screen.getByRole("button", {
      name: "Load More Enquiries",
    });
    await user.click(loadMoreBtn);

    expect(await screen.findByText("Myra Kapoor")).toBeInTheDocument();
    expect(screen.getByText("Aarav Singh")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Load More Enquiries" }),
    ).not.toBeInTheDocument();
  });

  it("opens lead activity sheet and displays follow-up timeline logs", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", mockCrmApi({ initialLeads: [LEAD_1] }));

    render(<CrmBoard />);

    const studentCell = await screen.findByText("Aarav Singh");
    await user.click(studentCell);

    await waitFor(() => {
      expect(
        screen.getByText("Enquiry created via website"),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: "Call Parent" })).toHaveAttribute(
      "href",
      "tel:9876543210",
    );
  });
});