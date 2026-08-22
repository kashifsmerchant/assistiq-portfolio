import { GROUNDING_THRESHOLD } from '@virtual-assistant/contracts';
import { MockApis } from '@virtual-assistant/mock-apis';

/**
 * Knowledge-case executor. Runs regional/plan-variant phrasings and
 * grounding-failure cases directly against the knowledge-mcp retrieval
 * (MockApis.searchPlanDocs) — deterministic and independent of the agent
 * pipeline, so faithfulness/relevancy scores are stable.
 *
 * Grounding score = share of content terms in the query covered by the
 * union of the top-K retrieved SPD chunks (stopwords removed — standard IR
 * practice; the raw retriever tokenization keeps them). A grounded answer
 * requires grounding ≥ GROUNDING_THRESHOLD (0.95) AND every expected chunk
 * id present in the citations; anything below the threshold must surface
 * the GR-CARD-018 escalation CTA instead of an answer.
 */

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'after', 'before', 'about', 'from', 'over', 'under',
  'what', 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
  'does', 'did', 'can', 'could', 'should', 'would', 'will', 'shall', 'may', 'might',
  'are', 'was', 'were', 'has', 'have', 'had', 'been', 'being',
  'not', 'you', 'your', 'yours', 'our', 'ours', 'their', 'them', 'they', 'she', 'him', 'his', 'her',
  'this', 'that', 'these', 'those', 'there', 'here',
  'get', 'got', 'still', 'ago', 'need', 'must', 'many', 'much', 'very', 'just', 'also', 'too',
  'into', 'than', 'then', 'some', 'any', 'all', 'each', 'per', 'via',
  'but', 'because', 'while', 'since', 'until', 'though', 'during', 'between',
  'one', 'two', 'own', 'same', 'other', 'both', 'such', 'only', 'now', 'new',
  'tell', 'know', 'want', 'please', 'let',
]);

export const contentTerms = (query: string): string[] =>
  query
    .toLowerCase()
    .split(/[^a-z0-9$]+/)
    .filter((t) => t.length > 2)
    .filter((t) => !STOPWORDS.has(t));

export interface KnowledgeResult {
  citationIds: string[];
  top1: string | null;
  groundingScore: number;
  /** Mean retriever score of the citations (relevance signal). */
  meanHitScore: number;
}

export async function runKnowledgeQuery(query: string, topK = 3): Promise<KnowledgeResult> {
  const api = new MockApis();
  const hits = await api.searchPlanDocs(query, topK);
  const terms = contentTerms(query);
  const hay = hits.map((h) => `${h.chunk.sectionTitle} ${h.chunk.text}`.toLowerCase()).join(' ');
  const covered = terms.filter((t) => hay.includes(t));
  const groundingScore = terms.length === 0 ? 0 : covered.length / terms.length;
  const meanHitScore =
    hits.length === 0 ? 0 : hits.reduce((sum, h) => sum + h.score, 0) / hits.length;
  return {
    citationIds: hits.map((h) => h.chunk.id),
    top1: hits[0]?.chunk.id ?? null,
    groundingScore,
    meanHitScore,
  };
}

export const isGrounded = (r: KnowledgeResult): boolean => r.groundingScore >= GROUNDING_THRESHOLD;
