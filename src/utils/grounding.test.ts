import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractGroundingSources,
  isSafeHttpUrl,
  sanitizeInsightPayloadForBlueprint,
  sanitizeNotePayloadForBlueprint,
} from './grounding.ts';

describe('isSafeHttpUrl', () => {
  it('accepts valid http and https URLs', () => {
    assert.equal(isSafeHttpUrl('https://roadmap.sh/ai-data-scientist'), true);
    assert.equal(isSafeHttpUrl('http://example.com/docs'), true);
  });

  it('rejects javascript, data, file, and invalid URLs', () => {
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
    assert.equal(isSafeHttpUrl('file:///etc/passwd'), false);
    assert.equal(isSafeHttpUrl('not a url'), false);
    assert.equal(isSafeHttpUrl(''), false);
    assert.equal(isSafeHttpUrl(null), false);
  });
});

describe('extractGroundingSources', () => {
  it('deduplicates, sanitizes, and limits grounding chunks', () => {
    const sources = extractGroundingSources([
      { web: { uri: 'https://developer.mozilla.org/en-US/', title: 'MDN Web Docs' } },
      { web: { uri: 'https://developer.mozilla.org/en-US/', title: 'Duplicate MDN' } },
      { web: { uri: 'javascript:alert(1)', title: 'Bad Link' } },
      { web: { uri: 'https://react.dev/learn' } },
    ]);

    assert.equal(sources.length, 2);
    assert.deepEqual(sources[0], {
      title: 'MDN Web Docs',
      uri: 'https://developer.mozilla.org/en-US/',
    });
    assert.deepEqual(sources[1], {
      title: 'react.dev',
      uri: 'https://react.dev/learn',
    });
  });

  it('handles undefined or empty arrays safely', () => {
    assert.deepEqual(extractGroundingSources(undefined), []);
    assert.deepEqual(extractGroundingSources([]), []);
  });
});

describe('sanitizeInsightPayloadForBlueprint', () => {
  it('enforces slug pattern, length caps, and URL array alignment', () => {
    const payload = sanitizeInsightPayloadForBlueprint({
      uid: 'user-123',
      careerSlug: 'AI / ML Engineer!',
      careerTitle: '  AI/ML Engineer  ',
      query: '  2026 PyTorch demand  ',
      summary: 'Strong demand for LLM evaluation and RAG pipelines.',
      sources: [
        { title: 'Google AI', uri: 'https://ai.google.dev' },
        { title: 'Unsafe', uri: 'javascript:void(0)' },
      ],
    });

    assert.equal(payload.uid, 'user-123');
    assert.equal(payload.careerSlug, 'ai-ml-engineer');
    assert.equal(payload.careerTitle, 'AI/ML Engineer');
    assert.equal(payload.query, '2026 PyTorch demand');
    assert.deepEqual(payload.sourceUrls, ['https://ai.google.dev']);
    assert.deepEqual(payload.sourceTitles, ['Google AI']);
  });
});

describe('sanitizeNotePayloadForBlueprint', () => {
  it('trims and caps note title and content', () => {
    const payload = sanitizeNotePayloadForBlueprint({
      projectTitle: '   ',
      content: '  Configured PostgreSQL pool  ',
    });

    assert.equal(payload.projectTitle, 'Workspace Note');
    assert.equal(payload.content, 'Configured PostgreSQL pool');
  });
});
