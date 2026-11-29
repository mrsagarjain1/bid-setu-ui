import type {
  AskAnswer,
  Brief,
  BriefSize,
  DocumentPage,
  Filters,
  Health,
  IngestRequest,
  IngestRun,
  ScrapeRequest,
  ScrapeRun,
  SourceId,
  SourceStatus,
  Stats,
  TenderDetail,
  TenderDocument,
  TenderListParams,
  TenderPage,
  TimelineResponse,
  UiConfig,
} from "@/lib/api-types";

// ============================================================
// Errors
// ============================================================

/** The API answered with an error. `code` is the API's stable error code (for example "not_found"). */
export class ApiClientError extends Error {
  public readonly code: string;
  public readonly detail: string;
  public readonly status: number;

  constructor(code: string, detail: string, status: number) {
    super(`[${code}] ${detail}`);
    this.name = "ApiClientError";
    this.code = code;
    this.detail = detail;
    this.status = status;
  }
}

/** No answer at all: the UI server itself could not be reached. */
export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NetworkError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads both error shapes: {"error": {...}} from the API and {"detail": [...]} from FastAPI validation. */
export function parseErrorBody(body: unknown, status: number): { code: string; detail: string } {
  if (isRecord(body) && isRecord(body.error) && typeof body.error.code === "string") {
    return {
      code: body.error.code,
      detail: typeof body.error.message === "string" ? body.error.message : "The request failed.",
    };
  }
  if (isRecord(body) && Array.isArray(body.detail)) {
    const first: unknown = body.detail[0];
    const message = isRecord(first) && typeof first.msg === "string" ? first.msg : null;
    return { code: "validation_error", detail: message ?? "The request was not valid." };
  }
  return { code: "unknown_error", detail: `The request failed with status ${status}.` };
}

/** A short sentence for a toast or an error box. */
export function describeError(error: unknown): string {
  if (error instanceof ApiClientError) return error.detail;
  if (error instanceof NetworkError) return "Could not reach the bid-setu UI server. Is it running?";
  return "Something went wrong. Please try again.";
}

// ============================================================
// Fetch wrapper
// ============================================================

/** Every call goes through this route on the UI's own server, which adds the API key where needed. */
export const API_BASE = "/api/bid";

type Params = Record<string, string | number | boolean | null | undefined>;

interface FetchOptions {
  method?: "GET" | "POST";
  body?: unknown;
  params?: Params;
  signal?: AbortSignal;
}

export function buildQuery(params?: Params): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.append(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { method = "GET", body, params, signal } = options;
  const init: RequestInit = { method, signal, cache: "no-store" };
  if (method === "POST") {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body ?? {});
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}${buildQuery(params)}`, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new NetworkError(error instanceof Error ? error.message : "Network request failed");
  }

  if (response.ok) {
    return (await response.json()) as T;
  }

  let errorBody: unknown;
  try {
    errorBody = await response.json();
  } catch {
    // The body was not JSON; the status code is all we have.
  }
  const { code, detail } = parseErrorBody(errorBody, response.status);
  throw new ApiClientError(code, detail, response.status);
}

// ============================================================
// URLs that the browser opens itself
// ============================================================

export function documentFileUrl(tenderId: string, docId: string): string {
  return `${API_BASE}/tenders/${encodeURIComponent(tenderId)}/documents/${encodeURIComponent(docId)}/file`;
}

export function calendarUrl(tenderId: string): string {
  return `${API_BASE}/tenders/${encodeURIComponent(tenderId)}/calendar.ics`;
}

// ============================================================
// Endpoints
// ============================================================

const tenderPath = (id: string) => `/tenders/${encodeURIComponent(id)}`;

export const getHealth = () => apiFetch<Health>("/health");
export const getStats = () => apiFetch<Stats>("/stats");
export const getFilters = () => apiFetch<Filters>("/filters");
export const getSources = () => apiFetch<SourceStatus[]>("/sources");

export const getTenders = (params: TenderListParams, signal?: AbortSignal) =>
  apiFetch<TenderPage>("/tenders", { params: params as Params, signal });

export const getTender = (id: string) => apiFetch<TenderDetail>(tenderPath(id));

export const getBrief = (id: string, size: BriefSize = "full") =>
  apiFetch<Brief>(`${tenderPath(id)}/brief`, { params: { size } });

export const getTimeline = (id: string) => apiFetch<TimelineResponse>(`${tenderPath(id)}/timeline`);

export const getDocuments = (id: string) => apiFetch<TenderDocument[]>(`${tenderPath(id)}/documents`);

export const getDocumentPage = (tenderId: string, docId: string, page: number) =>
  apiFetch<DocumentPage>(
    `${tenderPath(tenderId)}/documents/${encodeURIComponent(docId)}/pages/${page}`,
  );

export const askTender = (id: string, question: string) =>
  apiFetch<AskAnswer>(`${tenderPath(id)}/ask`, { method: "POST", body: { question } });

export const askAcross = (question: string, tenderIds: string[]) =>
  apiFetch<AskAnswer>("/ask", {
    method: "POST",
    body: { question, tender_ids: tenderIds },
  });

export const startIngest = (request: Partial<IngestRequest>) =>
  apiFetch<IngestRun>("/admin/ingest", { method: "POST", body: request });

export const getIngestRun = (runId: string) =>
  apiFetch<IngestRun>(`/admin/ingest/runs/${encodeURIComponent(runId)}`);

export const getIngestRuns = (limit = 10) =>
  apiFetch<IngestRun[]>("/admin/ingest/runs", { params: { limit } });

export const triggerScrape = (source: SourceId | "all", request: ScrapeRequest = {}) =>
  apiFetch<ScrapeRun | ScrapeRun[]>(`/admin/scrape/${source}`, { method: "POST", body: request });

export const getScrapeRuns = (limit = 10) =>
  apiFetch<ScrapeRun[]>("/admin/runs", { params: { limit } });

export const expireStale = () =>
  apiFetch<{ marked_expired: number }>("/admin/expire-stale", { method: "POST" });

/** The UI's own route (not the bid-setu API): is a key set on this UI server? */
export async function getUiConfig(): Promise<UiConfig> {
  let response: Response;
  try {
    response = await fetch("/api/config", { cache: "no-store" });
  } catch (error) {
    throw new NetworkError(error instanceof Error ? error.message : "Network request failed");
  }
  if (!response.ok) throw new ApiClientError("config_error", "The UI settings could not be read.", response.status);
  return (await response.json()) as UiConfig;
}
