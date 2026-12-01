import React from 'react';
export default function Analytics({ total, completed, percentage }) {
  return <section className="analytics" aria-label="Productivity analytics" aria-live="polite">
    <div className="stat"><span className="stat-label">TOTAL TASKS</span><strong data-testid="total">{total}</strong><span>Your full picture</span></div>
    <div className="stat"><span className="stat-label">COMPLETED</span><strong data-testid="completed">{completed}<small> / {total}</small></strong><span>Steps in the right direction</span></div>
    <div className="stat progress-stat"><span className="stat-label">COMPLETION RATE</span><strong data-testid="percentage">{percentage}%</strong><progress aria-label="Completion rate" value={percentage} max="100" /><span>{total ? `${total - completed} task${total - completed === 1 ? '' : 's'} to go` : 'Your next chapter starts here'}</span></div>
  </section>;
}
