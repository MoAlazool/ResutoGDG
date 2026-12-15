import { egressFetch } from '@resuto/integrations';
import { invalid } from '../../../common/errors/domain-error';
import type { TenantContext } from '../../../common/auth/context';
import type { StorageService } from '../../../common/storage/storage.service';

const download = egressFetch((url, init) => fetch(url, init), {
  provider: 'chatgpt_image', maxResponseBytes: 15 * 1024 * 1024, maxRedirects: 2, crossOriginRedirects: 'strip-credentials',
});

// Never send the restaurant's credentials or persist the temporary file URL.
export async function prepareImage(storage: StorageService, ctx: TenantContext, link: string) {
  let bytes: Buffer;
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !['files.oaiusercontent.com', 'files.openai.com', 'chatgpt.com', 'api.openai.com'].includes(url.hostname)
      && !/^files[0-9]+\.oaiusercontent\.com$/.test(url.hostname)) throw new Error();
    const response = await download(url.href, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error();
    bytes = Buffer.from(await response.arrayBuffer());
  } catch {
    throw invalid('image_download_failed', 'Could not read the ChatGPT file. Attach the image again (up to 15 MB).');
  }
  // File downloads can have application/octet-stream. Storage also checks the signature.
  const contentType = bytes[0] === 0xff ? 'image/jpeg' : bytes[0] === 0x89 ? 'image/png'
    : bytes.toString('ascii', 0, 4) === 'RIFF' ? 'image/webp' : '';
  if (!contentType) throw invalid('unsupported_media', 'Attach a PNG, JPEG or WebP image');
  return storage.store(ctx, { bytes, contentType, folder: 'studio' });
}
