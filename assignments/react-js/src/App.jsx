import React, { useEffect, useMemo, useState } from 'react';
import Analytics from './components/Analytics.jsx';
import TaskForm from './components/TaskForm.jsx';
import TaskList from './components/TaskList.jsx';
import { loadTasks, selectTasks, summarize } from './taskUtils.js';
export default function App() {
  const [tasks, setTasks] = useState(() => { try { return loadTasks(window.localStorage); } catch { return []; } });
  const [status, setStatus] = useState('All');
  const [sortByPriority, setSortByPriority] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  useEffect(() => { try { window.localStorage.setItem('f-lab-tasks-v1', JSON.stringify(tasks)); setStorageWarning(false); } catch { setStorageWarning(true); } }, [tasks]);
  const analytics = useMemo(() => summarize(tasks), [tasks]);
  const visibleTasks = useMemo(() => selectTasks(tasks, status, sortByPriority), [tasks, status, sortByPriority]);
  function addTask(task) { setTasks(previous => [...previous, { ...task, id: crypto.randomUUID(), completed: false }]); }
  function toggleTask(id) { setTasks(previous => previous.map(task => task.id === id ? { ...task, completed: !task.completed } : task)); }
  function deleteTask(id) { setTasks(previous => previous.filter(task => task.id !== id)); }
  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="./"><span className="brand-mark" aria-hidden="true">✓</span>Task Tracker<span className="brand-note">/ YOUR DAILY WORKSPACE</span></a><span className="course">FULL STACK DEVELOPMENT · REACT JS</span></header>
    <main><section className="intro"><div><span className="eyebrow">A CLEARER DAY STARTS HERE</span><h1>Less busy.<br/><em>More done.</em></h1><p>Make space for what matters. Plan your tasks,<br className="desktop-break"/> set your priorities, and watch your progress.</p></div><div className="intro-note"><span className="note-dot"/> A little progress, every day.</div></section>
    {storageWarning && <p className="error" role="status">Browser storage is unavailable. Your tasks work for this session but may not survive a refresh.</p>}
    <Analytics {...analytics} />
    <div className="workspace"><TaskForm onAdd={addTask} /><section className="panel tasks-panel" aria-labelledby="tasks-title"><div className="list-heading"><div><span className="eyebrow">YOUR NEXT STEPS</span><h2 id="tasks-title">The task list <span className="count">{visibleTasks.length}</span></h2></div><button type="button" className="sort" aria-pressed={sortByPriority} onClick={() => setSortByPriority(value => !value)}>{sortByPriority ? 'Priority: High → Low' : 'Sort by priority'}</button></div><div className="filters" role="group" aria-label="Filter by status">{['All', 'Pending', 'Completed'].map(filter => <button type="button" key={filter} aria-pressed={status === filter} onClick={() => setStatus(filter)}>{filter}</button>)}</div><TaskList tasks={visibleTasks} onToggle={toggleTask} onDelete={deleteTask} /><p className="list-footer">{visibleTasks.length} shown · Analytics always include all tasks</p></section></div>
    </main><footer className="page-footer"><span>Built with React, functional components & hooks.</span><span>Small steps. Real progress.</span></footer>
  </div>;
}
