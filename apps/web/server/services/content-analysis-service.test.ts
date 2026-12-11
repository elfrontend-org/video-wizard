import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { contentAnalysisService } from './content-analysis-service';

const transcript =
  '[00:59.875 - 01:30.125] The first photo from the mission reveals how the team found its way home using a handwritten map.';
const analysis = {
  clips: [
    {
      start_time: 59.875,
      end_time: 90.125,
      viral_score: 87,
      summary: 'A rescue story',
      hook: 'The photo hides a clue',
      conclusion: 'The team found its way home',
    },
  ],
  total_clips: 1,
  analysis_summary: 'One clip about the mission',
};

beforeEach(() => {
  vi.stubEnv('CONTENT_ANALYSIS_PROVIDER', 'openrouter');
  vi.stubEnv('OPENROUTER_API_KEY', 'openrouter-test-key');
  vi.stubEnv('OPENROUTER_MODEL', '');
  vi.stubEnv('OPENAI_API_KEY', 'unused-openai-test-key');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function mockRouter(content: string) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
    Response.json({
      id: 'clip-analysis',
      created: 123,
      model: 'vendor/model:free',
      choices: [
        {
          index: 0,
          finish_reason: 'stop',
          message: { role: 'assistant', content },
        },
      ],
      usage: { prompt_tokens: 40, completion_tokens: 20, total_tokens: 60 },
    })
  );
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

it('sends the clip schema to the free router and returns a structured analysis', async () => {
  const fetch = mockRouter(JSON.stringify(analysis));

  await expect(contentAnalysisService.analyzeTranscript(transcript)).resolves.toEqual(analysis);
  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, request] = fetch.mock.calls[0];
  expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
  expect(new Headers(request?.headers).get('authorization')).toBe('Bearer openrouter-test-key');
  expect(JSON.parse(String(request?.body))).toMatchObject({
    model: 'openrouter/free',
    provider: { require_parameters: true },
    response_format: {
      type: 'json_schema',
      json_schema: {
        strict: true,
        schema: {
          type: 'object',
          additionalProperties: false,
          required: ['clips', 'total_clips', 'analysis_summary'],
        },
      },
    },
  });
  expect(request?.body).toContain(transcript);
});

it('validates responses from OpenRouter against the clip schema without paid fallback', async () => {
  const invalidAnalysis = { ...analysis, clips: [{ ...analysis.clips[0], viral_score: 101 }] };
  const fetch = mockRouter(JSON.stringify(invalidAnalysis));

  await expect(contentAnalysisService.analyzeTranscript(transcript)).rejects.toThrow(
    'Content analysis failed'
  );
  expect(fetch).toHaveBeenCalledTimes(1);
});
