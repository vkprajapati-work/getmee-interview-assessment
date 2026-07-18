import { jest } from '@jest/globals';
import { AiProviderError } from '../../shared/errors.js';
import { GeminiAiProvider } from './gemini-ai-provider.js';

interface FakeFetchResponse {
  ok: boolean;
  status?: number;
  json?: () => Promise<unknown>;
}

const buildGeminiResponse = (jsonText: string): unknown => ({
  candidates: [{ content: { parts: [{ text: jsonText }] } }],
});

const mockFetchOnce = (response: FakeFetchResponse) => {
  const fetchMock = jest.fn<() => Promise<FakeFetchResponse>>().mockResolvedValue(response);
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
};

describe('GeminiAiProvider', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('throws when no API key is configured', async () => {
    const provider = new GeminiAiProvider(undefined, 'gemini-test-model');

    await expect(provider.extractResumeProfile({ resumeText: 'resume text' })).rejects.toThrow(
      AiProviderError,
    );
  });

  it('parses a valid JSON candidate response into a schema-valid resume profile', async () => {
    const fetchMock = mockFetchOnce({
      ok: true,
      json: () =>
        Promise.resolve(
          buildGeminiResponse(
            JSON.stringify({
              summary: 'Experienced frontend engineer.',
              skills: ['react', 'typescript'],
              experience: ['Built a design system used by 10 teams.'],
            }),
          ),
        ),
    });

    const provider = new GeminiAiProvider('test-key', 'gemini-test-model');
    const profile = await provider.extractResumeProfile({
      resumeText: 'resume text',
      targetRole: 'Frontend Engineer',
    });

    expect(profile.skills).toEqual(['react', 'typescript']);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('gemini-test-model'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('throws an AiProviderError when the HTTP response is not ok', async () => {
    mockFetchOnce({ ok: false, status: 429 });

    const provider = new GeminiAiProvider('test-key', 'gemini-test-model');

    await expect(provider.extractResumeProfile({ resumeText: 'resume text' })).rejects.toThrow(
      AiProviderError,
    );
  });

  it('throws an AiProviderError when the response text is not valid JSON', async () => {
    mockFetchOnce({
      ok: true,
      json: () => Promise.resolve(buildGeminiResponse('not valid json')),
    });

    const provider = new GeminiAiProvider('test-key', 'gemini-test-model');

    await expect(provider.extractResumeProfile({ resumeText: 'resume text' })).rejects.toThrow(
      AiProviderError,
    );
  });

  it('throws when the parsed JSON does not match the expected schema', async () => {
    mockFetchOnce({
      ok: true,
      json: () => Promise.resolve(buildGeminiResponse(JSON.stringify({ unexpected: 'shape' }))),
    });

    const provider = new GeminiAiProvider('test-key', 'gemini-test-model');

    await expect(provider.extractResumeProfile({ resumeText: 'resume text' })).rejects.toThrow();
  });
});
