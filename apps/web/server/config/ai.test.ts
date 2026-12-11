import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiConfig from './ai';

beforeEach(() => {
  vi.stubEnv('CONTENT_ANALYSIS_PROVIDER', '');
  vi.stubEnv('OPENAI_API_KEY', '');
  vi.stubEnv('OPENROUTER_API_KEY', '');
  vi.stubEnv('OPENROUTER_MODEL', '');
});

afterEach(() => vi.unstubAllEnvs());

describe('content analysis configuration', () => {
  it('uses the replacement OpenAI model for an existing OpenAI installation', () => {
    vi.stubEnv('OPENAI_API_KEY', 'openai-test-key');

    expect(aiConfig.AI_MODELS.contentAnalysis.modelId).toBe('gpt-6.1-terra');
    expect(aiConfig.isContentAnalysisAvailable()).toBe(true);
  });

  it('uses the free router with only an OpenRouter key', () => {
    vi.stubEnv('CONTENT_ANALYSIS_PROVIDER', 'openrouter');
    vi.stubEnv('OPENROUTER_API_KEY', 'openrouter-test-key');

    expect(aiConfig.AI_MODELS.contentAnalysis.modelId).toBe('openrouter/free');
    expect(aiConfig.isContentAnalysisAvailable()).toBe(true);
  });

  it('accepts a pinned free model and trims whitespace', () => {
    vi.stubEnv('CONTENT_ANALYSIS_PROVIDER', 'openrouter');
    vi.stubEnv('OPENROUTER_API_KEY', 'openrouter-test-key');
    vi.stubEnv('OPENROUTER_MODEL', ' vendor/model:free ');

    expect(aiConfig.AI_MODELS.contentAnalysis.modelId).toBe('vendor/model:free');
  });

  it('requires the selected provider key even when the other key is configured', () => {
    vi.stubEnv('CONTENT_ANALYSIS_PROVIDER', 'openrouter');
    vi.stubEnv('OPENROUTER_API_KEY', '   ');
    vi.stubEnv('OPENAI_API_KEY', 'openai-test-key');

    expect(() => aiConfig.AI_MODELS.contentAnalysis).toThrow(/OPENROUTER_API_KEY/);
    expect(aiConfig.isContentAnalysisAvailable()).toBe(false);
  });

  it('rejects a paid OpenRouter model', () => {
    vi.stubEnv('CONTENT_ANALYSIS_PROVIDER', 'openrouter');
    vi.stubEnv('OPENROUTER_API_KEY', 'openrouter-test-key');
    vi.stubEnv('OPENROUTER_MODEL', 'vendor/model');

    expect(() => aiConfig.AI_MODELS.contentAnalysis).toThrow(/OPENROUTER_MODEL/);
    expect(aiConfig.isContentAnalysisAvailable()).toBe(false);
  });

  it('reports an unknown provider and keeps analysis unavailable', () => {
    vi.stubEnv('CONTENT_ANALYSIS_PROVIDER', 'invalid');

    expect(() => aiConfig.AI_MODELS.contentAnalysis).toThrow(/CONTENT_ANALYSIS_PROVIDER/);
    expect(aiConfig.isContentAnalysisAvailable()).toBe(false);
  });
});
