import { readFile, readdir, lstat } from 'node:fs/promises';
import { extname, relative, resolve } from 'node:path';

/** Shared by the portable SDK and ECHO's explicit authoring save operation. */
export const collectWorkshopSourceFiles = async (root, { maximumFileBytes, allowedExtensions }, current = root) => {
  const status = await lstat(current);
  if (!status.isDirectory() || status.isSymbolicLink()) throw new Error('Source directory must not be a symlink');
  const output = [];
  for (const entry of await readdir(current, { withFileTypes: true })) {
    const path = resolve(current, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Source symlink is not allowed: ${entry.name}`);
    if (entry.isDirectory()) { output.push(...await collectWorkshopSourceFiles(root, { maximumFileBytes, allowedExtensions }, path)); continue; }
    if (!entry.isFile()) throw new Error(`Special source file is not allowed: ${entry.name}`);
    const relativePath = relative(root, path).split('\\').join('/');
    if (!allowedExtensions.has('*') && !allowedExtensions.has(extname(relativePath).toLowerCase())) throw new Error(`Unsupported source file: ${relativePath}`);
    let content;
    try { content = new TextDecoder('utf-8', { fatal: true }).decode(await readFile(path)); }
    catch { throw new Error(`Source must be UTF-8 text; put binary payloads in the content directory: ${relativePath}`); }
    if (Buffer.byteLength(content) > maximumFileBytes) throw new Error(`Source file exceeds ${maximumFileBytes} bytes: ${relativePath}`);
    output.push({ path: relativePath, content });
  }
  return output.sort((left, right) => left.path.localeCompare(right.path));
};
