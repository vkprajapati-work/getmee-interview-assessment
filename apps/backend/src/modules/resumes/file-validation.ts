import { fileTypeFromBuffer } from 'file-type';
import { BadRequestError } from '../../shared/errors.js';

export interface DetectedFileType {
  ext: 'pdf' | 'docx';
  mime: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

/**
 * Validates the upload by sniffing its actual byte content — never the client-supplied
 * `Content-Type` header or the filename extension, both of which are trivially spoofable.
 */
export const detectAndValidateFileType = async (buffer: Buffer): Promise<DetectedFileType> => {
  const detected = await fileTypeFromBuffer(buffer);

  if (
    !detected ||
    !ALLOWED_MIME_TYPES.has(detected.mime) ||
    (detected.ext !== 'pdf' && detected.ext !== 'docx')
  ) {
    throw new BadRequestError('Only PDF and DOCX resumes are supported');
  }

  return { ext: detected.ext, mime: detected.mime };
};
