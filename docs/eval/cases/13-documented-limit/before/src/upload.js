function validateUpload(file) {
  if (!file || !file.name) {
    throw new Error("file is required");
  }
  return file;
}

module.exports = { validateUpload };
