import fs from 'node:fs';

const CHUNK = 30;

/**
 * Avoid Windows "command line too long" and skip deleted paths.
 * @param {string[]} files
 * @returns {string[]}
 */
function prettierChunks(files) {
  const existing = files.filter((file) => fs.existsSync(file));
  const commands = [];
  for (let i = 0; i < existing.length; i += CHUNK) {
    const chunk = existing.slice(i, i + CHUNK);
    commands.push(
      `prettier --write --ignore-unknown ${chunk.map((f) => `"${f}"`).join(' ')}`,
    );
  }
  return commands;
}

/** @type {import('lint-staged').Configuration} */
export default {
  // Keep pre-commit scoped like `yarn format` (docs are huge; use format:docs separately).
  '{cms/tools,cms/extensions/**/src,tools,wiki/src,.github,.}/**/*.{ts,tsx,js,jsx,css,json,md,yml,yaml}':
    prettierChunks,
  '{cms,wiki}/*.{ts,tsx,js,jsx,css,json,md,yml,yaml}': prettierChunks,
  '*.{ts,tsx,js,jsx,css,json,md,yml,yaml}': prettierChunks,
};
