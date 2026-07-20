import { BadRequestError } from '../../shared/errors.js';
import { detectAndValidateFileType } from './file-validation.js';
import { buildMinimalPdf } from './test-helpers/build-minimal-pdf.js';

describe('detectAndValidateFileType', () => {
  it('accepts a genuine PDF', async () => {
    const pdf = buildMinimalPdf('Resume text');

    const result = await detectAndValidateFileType(pdf);

    expect(result).toEqual({ ext: 'pdf', mime: 'application/pdf' });
  });

  it('rejects a plain-text buffer masquerading as a resume', async () => {
    const fakeResume = Buffer.from('Not actually a PDF or DOCX, just plain text.', 'utf-8');

    await expect(detectAndValidateFileType(fakeResume)).rejects.toBeInstanceOf(BadRequestError);
  });

  it('rejects an empty buffer', async () => {
    await expect(detectAndValidateFileType(Buffer.alloc(0))).rejects.toBeInstanceOf(
      BadRequestError,
    );
  });
});
