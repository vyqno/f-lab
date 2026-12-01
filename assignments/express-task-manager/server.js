const express = require('express');

/**
 * Create a task API with its own private in-memory task list.
 * Each task has a numeric id and a non-empty string title.
 */
function createApp() {
  const app = express();
  const tasks = [];
  let nextId = 1;

  app.use(express.json());

  app.get('/tasks', (req, res) => {
    res.status(200).json(tasks);
  });

  app.post('/tasks', (req, res) => {
    const { title } = req.body || {};

    if (typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title must be a non-empty string' });
    }

    const task = { id: nextId, title: title.trim() };
    nextId += 1;
    tasks.push(task);
    return res.status(201).json(task);
  });

  app.delete('/tasks/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'id must be a positive integer' });
    }

    const taskIndex = tasks.findIndex((task) => task.id === id);
    if (taskIndex === -1) {
      return res.status(404).json({ error: 'task not found' });
    }

    tasks.splice(taskIndex, 1);
    return res.status(204).send();
  });

  // Handle malformed JSON sent to express.json().
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'invalid JSON' });
    }
    return next(err);
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'route not found' });
  });

  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => {
    console.log(`Task API listening on http://localhost:${port}`);
  });
}

module.exports = { createApp };
