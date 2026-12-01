'use strict';

const fs = require('node:fs');
const path = require('node:path');

const message = process.argv.slice(2).join(' ').trim();

if (!message) {
  console.error('Error: provide a non-empty note message.');
  process.exitCode = 1;
} else {
  const notesPath = path.join(__dirname, 'notes.txt');
  const entry = `[${new Date().toISOString()}] ${message}\n`;

  fs.appendFile(notesPath, entry, 'utf8', (error) => {
    if (error) {
      console.error(`Error: could not append note: ${error.message}`);
      process.exitCode = 1;
    }
  });
}
