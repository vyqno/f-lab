'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const test = require('node:test');

const execFileAsync = promisify(execFile);
const sourceLogger = path.join(__dirname, 'logger.js');

async function withIsolatedLogger(run) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'note-logger-'));
  const loggerPath = path.join(directory, 'logger.js');
  await fs.copyFile(sourceLogger, loggerPath);

  try {
    await run({ directory, loggerPath, notesPath: path.join(directory, 'notes.txt') });
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
}

test('appends a timestamped note from multiple arguments', async () => {
  await withIsolatedLogger(async ({ directory, loggerPath, notesPath }) => {
    await execFileAsync(process.execPath, [loggerPath, 'Buy', 'milk'], { cwd: directory });
    const contents = await fs.readFile(notesPath, 'utf8');

    assert.match(contents, /^\[\d{4}-\d{2}-\d{2}T.*Z\] Buy milk\n$/);
  });
});

test('accepts a quoted message as one argument', async () => {
  await withIsolatedLogger(async ({ directory, loggerPath, notesPath }) => {
    await execFileAsync(process.execPath, [loggerPath, 'Call the dentist tomorrow'], { cwd: directory });
    const contents = await fs.readFile(notesPath, 'utf8');

    assert.match(contents, /\] Call the dentist tomorrow\n$/);
  });
});

test('preserves existing notes when appending', async () => {
  await withIsolatedLogger(async ({ directory, loggerPath, notesPath }) => {
    await fs.writeFile(notesPath, 'existing note\n', 'utf8');
    await execFileAsync(process.execPath, [loggerPath, 'new note'], { cwd: directory });
    const contents = await fs.readFile(notesPath, 'utf8');

    assert.match(contents, /^existing note\n\[.*\] new note\n$/s);
  });
});

test('rejects an empty or whitespace-only message without creating notes', async () => {
  await withIsolatedLogger(async ({ directory, loggerPath, notesPath }) => {
    await assert.rejects(
      execFileAsync(process.execPath, [loggerPath, '   '], { cwd: directory }),
      (error) => error.code === 1 && /non-empty note message/.test(error.stderr),
    );
    await assert.rejects(fs.access(notesPath));
  });
});
