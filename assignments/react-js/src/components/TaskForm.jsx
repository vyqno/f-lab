import React, { useState } from 'react';
import { PRIORITIES } from '../taskUtils.js';
export default function TaskForm({ onAdd }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    if (!title.trim() || !description.trim()) { setError('Please enter a title and description.'); return; }
    onAdd({ title: title.trim(), description: description.trim(), priority });
    setTitle(''); setDescription(''); setPriority('Medium'); setError('');
  }
  return <section className="panel composer" aria-labelledby="new-task-title">
    <div className="section-heading"><span className="eyebrow">MAKE A LITTLE PROGRESS</span><h2 id="new-task-title">What’s on your list?</h2><p>Give your next step a name and a priority.</p></div>
    <form onSubmit={submit}>
      <label htmlFor="task-title">Task title</label><input id="task-title" value={title} onChange={e => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Finish the React assignment" required />
      <label htmlFor="task-description">Description</label><textarea id="task-description" value={description} onChange={e => setDescription(e.target.value)} maxLength={1000} placeholder="A few details to keep you focused…" rows={4} required />
      <label htmlFor="task-priority">Priority</label><select id="task-priority" value={priority} onChange={e => setPriority(e.target.value)}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" type="submit">Add task <span aria-hidden="true">+</span></button>
    </form>
    <div className="tip"><strong>One thing at a time.</strong><p>Small, clear tasks make big projects feel possible.</p></div>
  </section>;
}
