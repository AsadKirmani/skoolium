const VERCEL_API_BASE = "https://api.vercel.com";

export function isVercelDomainsConfigured(): boolean {
  return Boolean(process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID);
}

function getVercelConfig() {
  const token = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;

  if (!token || !projectId) {
    throw new Error("VERCEL_TOKEN or VERCEL_PROJECT_ID is not configured");
  }

  return { token, projectId, teamId };
}

function withTeamQuery(path: string, teamId?: string): string {
  if (!teamId) return `${VERCEL_API_BASE}${path}`;
  const sep = path.includes("?") ? "&" : "?";
  return `${VERCEL_API_BASE}${path}${sep}teamId=${encodeURIComponent(teamId)}`;
}

async function vercelFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const { token, teamId } = getVercelConfig();
  const res = await fetch(withTeamQuery(path, teamId), {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Vercel API error (${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

export interface VercelDomainVerificationChallenge {
  type: string;
  domain: string;
  value: string;
  reason?: string;
}

export interface VercelProjectDomainResponse {
  name: string;
  apexName: string;
  verified: boolean;
  verification?: VercelDomainVerificationChallenge[];
}

export interface VercelDomainConfigResponse {
  configuredBy: "CNAME" | "A" | "http" | "dns-01" | null;
  misconfigured: boolean;
  recommendedCNAME?: Array<{ rank: number; value: string }>;
  recommendedIPv4?: Array<{ rank: number; value: string[] }>;
}

export interface VercelDomainStatus {
  domain: string;
  verified: boolean;
  misconfigured: boolean;
  ready: boolean;
  txtChallenge: VercelDomainVerificationChallenge | null;
  recommendedDns:
    | { type: "A"; name: "@"; value: string }
    | { type: "CNAME"; name: string; value: string };
}

export async function addDomainToVercel(domain: string) {
  const { projectId } = getVercelConfig();
  return vercelFetch<VercelProjectDomainResponse>(
    `/v10/projects/${encodeURIComponent(projectId)}/domains`,
    {
      method: "POST",
      body: JSON.stringify({ name: domain }),
    },
  );
}

export async function checkDomainOnVercel(
  domain: string,
): Promise<VercelDomainStatus> {
  const { projectId } = getVercelConfig();

  const [projectDomain, config] = await Promise.all([
    vercelFetch<VercelProjectDomainResponse>(
      `/v9/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(domain)}`,
    ),
    vercelFetch<VercelDomainConfigResponse>(
      `/v6/domains/${encodeURIComponent(domain)}/config?projectIdOrName=${encodeURIComponent(projectId)}`,
    ),
  ]);

  const preferredIp =
    config.recommendedIPv4?.find((r) => r.rank === 1)?.value?.[0] ??
    "76.76.21.21";
  const preferredCname =
    config.recommendedCNAME
      ?.find((r) => r.rank === 1)
      ?.value?.replace(/\.$/, "") ?? "cname.vercel-dns.com";

  return {
    domain,
    verified: projectDomain.verified,
    misconfigured: config.misconfigured,
    ready: projectDomain.verified && !config.misconfigured,
    txtChallenge:
      projectDomain.verification?.find((v) => v.type === "TXT") ?? null,
    recommendedDns:
      domain.split(".").length === 2
        ? { type: "A", name: "@", value: preferredIp }
        : {
            type: "CNAME",
            name: domain.split(".")[0],
            value: preferredCname,
          },
  };
}

export async function verifyDomainOnVercel(domain: string) {
  const { projectId } = getVercelConfig();
  return vercelFetch<VercelProjectDomainResponse>(
    `/v9/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(domain)}/verify`,
    { method: "POST" },
  );
}

export async function removeDomainFromVercel(domain: string) {
  const { projectId } = getVercelConfig();
  return vercelFetch(
    `/v9/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(domain)}`,
    { method: "DELETE" },
  );
}
