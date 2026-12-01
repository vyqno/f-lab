import React from 'react';
import TaskItem from './TaskItem.jsx';
export default function TaskList({ tasks, onToggle, onDelete }) {
  if (!tasks.length) return <div className="empty"><div className="empty-icon" aria-hidden="true">✓</div><h3>A little room to focus.</h3><p>No tasks in this view. Add a task or try another filter.</p></div>;
  return <ul className="task-list" aria-label="Tasks">{tasks.map(task => <TaskItem key={task.id} task={task} onToggle={onToggle} onDelete={onDelete} />)}</ul>;
}
