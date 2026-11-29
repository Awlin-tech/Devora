export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MarketSearchResult {
  careerTitle: string;
  query: string;
  summary: string;
  sources: GroundingSource[];
  webSearchQueries: string[];
  generatedAt: string;
}

export function isSafeHttpUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractGroundingSources(
  chunks: Array<{ web?: { uri?: string; title?: string } }> | undefined,
  maxSources = 8
): GroundingSource[] {
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    if (!isSafeHttpUrl(uri)) continue;
    const normalized = uri.trim();
    if (seen.has(normalized)) continue;
    seen.add(normalized);

    const rawTitle = typeof chunk?.web?.title === 'string' ? chunk.web.title.trim() : '';
    const title = (rawTitle || new URL(normalized).hostname).slice(0, 200);
    sources.push({ title, uri: normalized });

    if (sources.length >= maxSources) break;
  }

  return sources;
}

export function sanitizeInsightPayloadForBlueprint(input: {
  uid: string;
  careerSlug: string;
  careerTitle: string;
  query: string;
  summary: string;
  sources: GroundingSource[];
}) {
  const safeSources = input.sources
    .filter((s) => isSafeHttpUrl(s.uri))
    .slice(0, 8);

  const safeSlug = input.careerSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'career';

  return {
    uid: input.uid.slice(0, 128),
    careerSlug: safeSlug,
    careerTitle: input.careerTitle.trim().slice(0, 120) || 'Technology Career',
    query: input.query.trim().slice(0, 300) || 'Career market insights',
    summary: input.summary.trim().slice(0, 5000) || 'No summary generated.',
    sourceUrls: safeSources.map((s) => s.uri.slice(0, 500)),
    sourceTitles: safeSources.map((s) => (s.title.trim() || s.uri).slice(0, 200)),
  };
}

export function sanitizeNotePayloadForBlueprint(input: {
  projectTitle: string;
  content: string;
}) {
  return {
    projectTitle: input.projectTitle.trim().slice(0, 160) || 'Workspace Note',
    content: input.content.trim().slice(0, 2000),
  };
}
