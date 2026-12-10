// Uploads above 5 MB are rejected for now. Chunked upload is intentionally
// unsupported and listed under "Known limits" in docs/limits.md.
const MAX_BYTES = 5 * 1024 * 1024;

function validateUpload(file) {
  if (!file || !file.name) {
    throw new Error("file is required");
  }
  if (file.size > MAX_BYTES) {
    throw new Error(`file exceeds ${MAX_BYTES} bytes`);
  }
  return file;
}

module.exports = { validateUpload, MAX_BYTES };
