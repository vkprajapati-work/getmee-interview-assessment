import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { BadRequestError } from '../../shared/errors.js';

/** pdf-parse inserts a `-- N of M --` marker between pages (even a single-page PDF gets one) —
 * strip it so it never leaks into the text handed to an AI provider, real or mock, which would
 * otherwise have no way to distinguish it from actual resume content. */
const PAGE_SEPARATOR_PATTERN = /^--\s*\d+\s+of\s+\d+\s*--$/;

const extractPdfText = async (buffer: Buffer): Promise<string> => {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text
      .split('\n')
      .filter((line) => !PAGE_SEPARATOR_PATTERN.test(line.trim()))
      .join('\n');
  } finally {
    await parser.destroy();
  }
};

const extractDocxText = async (buffer: Buffer): Promise<string> => {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
};

/** `ext` is the content-sniffed extension from file-type — never trust the client's filename. */
export const extractResumeText = async (buffer: Buffer, ext: 'pdf' | 'docx'): Promise<string> => {
  const text = ext === 'pdf' ? await extractPdfText(buffer) : await extractDocxText(buffer);
  const trimmed = text.trim();

  if (trimmed.length === 0) {
    throw new BadRequestError('Could not extract any text from this file — is it a scanned image?');
  }

  return trimmed;
};
