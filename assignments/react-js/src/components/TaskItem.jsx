import React from 'react';
export default function TaskItem({ task, onToggle, onDelete }) {
  return <li className={`task ${task.completed ? 'is-complete' : ''}`}>
    <input className="task-check" type="checkbox" checked={task.completed} onChange={() => onToggle(task.id)} aria-label={`${task.completed ? 'Mark as pending' : 'Mark as completed'}: ${task.title}`} />
    <div className="task-copy"><div className="task-title-row"><h3>{task.title}</h3><span className={`badge ${task.priority.toLowerCase()}`}>{task.priority}</span></div><p>{task.description}</p><span className="task-status">{task.completed ? 'Completed' : 'Pending'}</span></div>
    <button className="delete" type="button" onClick={() => onDelete(task.id)} aria-label={`Delete task: ${task.title}`}>Delete</button>
  </li>;
}
