const path = require('path');
const { Readable } = require('stream');
const archiver = require('archiver');
const AppError = require('../utils/AppError');

function deduplicateFilename(filename, usedNames) {
  const safeName = path.basename(filename || 'image.jpg').replace(/[\r\n"]/g, '_');
  if (!usedNames.has(safeName.toLowerCase())) {
    usedNames.add(safeName.toLowerCase());
    return safeName;
  }

  const parsed = path.parse(safeName);
  let index = 2;
  while (true) {
    const candidate = `${parsed.name} (${index})${parsed.ext}`;
    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase());
      return candidate;
    }
    index += 1;
  }
}

function buildContentDisposition(filename) {
  const safeAscii = path
    .basename(filename || 'download')
    .replace(/[^\x20-\x7E]/g, '_')
    .replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(path.basename(filename || 'download'));
  return `attachment; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
}

async function fetchImageStream(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok || !response.body) {
    throw new AppError(`Failed to retrieve image from storage (status ${response.status})`, 502);
  }
  return {
    stream: Readable.fromWeb(response.body),
    contentType: response.headers.get('content-type') || 'application/octet-stream',
    contentLength: response.headers.get('content-length'),
  };
}

async function streamSingleImageDownload(res, image) {
  const { stream, contentType, contentLength } = await fetchImageStream(image.url);
  const filename = image.originalFilename || `image.${image.format || 'jpg'}`;

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', buildContentDisposition(filename));
  if (contentLength) {
    res.setHeader('Content-Length', contentLength);
  }

  stream.on('error', (err) => {
    if (!res.headersSent) {
      res.status(502).json({ success: false, message: 'Failed to stream image download' });
    } else {
      res.destroy(err);
    }
  });

  stream.pipe(res);
}

async function streamProductImagesZip(res, product) {
  if (!product.images || product.images.length === 0) {
    throw new AppError('This product has no images to download', 400);
  }

  const archiveSlug = product.slug || product.sku || 'product-images';
  const zipFilename = `${archiveSlug}-images.zip`;

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', buildContentDisposition(zipFilename));

  const archive = archiver('zip', { zlib: { level: 6 } });

  archive.on('warning', (err) => {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  });

  archive.on('error', (err) => {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: `ZIP generation failed: ${err.message}` });
    } else {
      res.destroy(err);
    }
  });

  archive.pipe(res);

  const usedNames = new Set();
  for (const image of product.images) {
    const filename = deduplicateFilename(
      image.originalFilename || `image-${image._id}.${image.format || 'jpg'}`,
      usedNames
    );
    const { stream } = await fetchImageStream(image.url);
    archive.append(stream, { name: filename });
  }

  await archive.finalize();
}

module.exports = {
  streamSingleImageDownload,
  streamProductImagesZip,
  deduplicateFilename,
};
