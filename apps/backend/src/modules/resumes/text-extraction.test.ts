import { buildMinimalPdf } from './test-helpers/build-minimal-pdf.js';
import { extractResumeText } from './text-extraction.js';

describe('extractResumeText', () => {
  it('extracts text from a genuinely valid PDF', async () => {
    const pdf = buildMinimalPdf('Jane Doe Frontend Engineer React TypeScript');

    const text = await extractResumeText(pdf, 'pdf');

    expect(text).toContain('Jane Doe');
    expect(text).toContain('React');
  });

  it("strips pdf-parse's own page-separator marker (`-- N of M --`) from the result", async () => {
    // pdf-parse inserts this marker between pages — even a single-page PDF gets one — so it's
    // always present in real output, not just a quirk of this test fixture. Left in, a naive
    // consumer (like MockAiProvider's bullet-detection heuristic) misreads the leading "--" as a
    // bullet point; a real AI provider would also see it as noise in the prompt. Caught via a
    // live manual walkthrough, not by earlier unit tests, since they only checked substring
    // containment, never the full extracted text.
    const pdf = buildMinimalPdf('Jane Doe Frontend Engineer React TypeScript');

    const text = await extractResumeText(pdf, 'pdf');

    expect(text).not.toMatch(/--\s*\d+\s+of\s+\d+\s*--/);
  });
});
