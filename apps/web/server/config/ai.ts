import { createOpenAI } from '@ai-sdk/openai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { ConfigurationError, requireEnv } from '../lib/utils';

export const AI_MODELS = {
  get contentAnalysis() {
    const config = getContentAnalysisConfig();

    if (config.provider === 'openrouter') {
      return createOpenRouter({ apiKey: config.apiKey }).chat(config.modelId, {
        provider: { require_parameters: true },
      });
    }

    return createOpenAI({ apiKey: config.apiKey }).responses('gpt-6.1-terra');
  },
} as const;

function getProviderKey(name: string): string {
  const key = requireEnv(name).trim();
  if (!key) throw new ConfigurationError(`Environment variable ${name} is required but not set`);
  return key;
}

export function getOpenAIConfig() {
  return { apiKey: getProviderKey('OPENAI_API_KEY') };
}

function getContentAnalysisConfig() {
  const provider = process.env.CONTENT_ANALYSIS_PROVIDER?.trim() || 'openai';

  switch (provider) {
    case 'openai':
      return { provider, ...getOpenAIConfig() } as const;
    case 'openrouter': {
      const apiKey = getProviderKey('OPENROUTER_API_KEY');
      const modelId = process.env.OPENROUTER_MODEL?.trim() || 'openrouter/free';

      if (modelId !== 'openrouter/free' && !/^[^/\s]+\/[^/\s]+:free$/.test(modelId)) {
        throw new ConfigurationError(
          'OPENROUTER_MODEL must be openrouter/free or a :free model ID'
        );
      }

      return { provider, apiKey, modelId } as const;
    }
    default:
      throw new ConfigurationError('CONTENT_ANALYSIS_PROVIDER must be openai or openrouter');
  }
}

export function validateAIConfig(): void {
  getContentAnalysisConfig();
}

export function isContentAnalysisAvailable(): boolean {
  try {
    validateAIConfig();
    return true;
  } catch (error) {
    if (error instanceof ConfigurationError) return false;
    throw error;
  }
}
