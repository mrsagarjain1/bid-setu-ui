/**
 * Names for the shapes the bid-setu API returns. The shapes themselves come from api-schema.d.ts,
 * which is generated from the API (see README: npm run gen:types), so they cannot drift.
 */
import type { components, operations } from "./api-schema";

type Schemas = components["schemas"];

export type SourceId = Schemas["SourceId"];
export type TenderStatus = Schemas["TenderStatus"];
export type DocumentKind = Schemas["DocumentKind"];
export type DocumentStatus = Schemas["DocumentStatus"];
export type DateEvent = Schemas["DateEvent"];
export type BriefStatus = Schemas["BriefStatus"];
export type BriefSize = Schemas["BriefResponse"]["size"];
export type IngestRunStatus = Schemas["IngestRunStatus"];
export type ScrapeRunStatus = Schemas["ScrapeRunStatus"];

export type TenderCard = Schemas["TenderCardResponse"];
export type TenderDetail = Schemas["TenderDetailResponse"];
export type TenderPage = Schemas["PaginatedResponse_TenderCardResponse_"];
export type TenderListParams = NonNullable<
  operations["list_tenders_api_v1_tenders_get"]["parameters"]["query"]
>;

export type Stats = Schemas["StatsResponse"];
export type Filters = Schemas["FiltersResponse"];
export type FacetOption = Schemas["FacetOption"];
export type SourceStatus = Schemas["SourceStatusResponse"];
export type Health = Schemas["HealthResponse"];

export type Brief = Schemas["BriefResponse"];
export type TimelineResponse = Schemas["TimelineResponse"];
export type Timeline = Schemas["Timeline"];
export type TimelineEvent = Schemas["TimelineEvent"];
export type TimelineConflict = Schemas["TimelineConflict"];
export type WatchOut = Schemas["WatchOut"];
export type AmountFact = Schemas["AmountFact"];
export type BriefDocument = Schemas["BriefDocument"];
export type FactSource = Schemas["FactSource"];
export type TenderFacts = Schemas["TenderFacts"];
export type EligibilityItem = Schemas["EligibilityItem"];
export type DateFact = Schemas["DateFact"];
export type CorrigendumFact = Schemas["CorrigendumFact"];

export type TenderDocument = Schemas["DocumentStatusResponse"];
export type DocumentPage = Schemas["DocumentPageResponse"];

export type AskAnswer = Schemas["AskAnswer"];
export type AnswerClaim = Schemas["AnswerClaim"];
export type Citation = Schemas["Citation"];
export type Passage = Schemas["Passage"];

export type IngestRun = Schemas["IngestRunResponse"];
export type IngestRequest = Schemas["IngestTriggerRequest"];
export type ScrapeRun = Schemas["ScrapeRunResponse"];
export type ScrapeRequest = Schemas["ScrapeTriggerRequest"];

/** What the UI's own /api/config route says about this UI server. */
export interface UiConfig {
  apiUrl: string;
  keyConfigured: boolean;
}
