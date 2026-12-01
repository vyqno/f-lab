export const PRIORITIES = ['Low', 'Medium', 'High'];
const rank = { High: 0, Medium: 1, Low: 2 };
export function selectTasks(tasks, status, sortByPriority) {
  const visible = tasks.filter(task => status === 'All' || (status === 'Completed' ? task.completed : !task.completed));
  return sortByPriority ? visible.sort((a, b) => rank[a.priority] - rank[b.priority]) : visible;
}
export function summarize(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, percentage: tasks.length ? Math.round(completed / tasks.length * 100) : 0 };
}
export function loadTasks(storage) {
  try {
    const saved = JSON.parse(storage.getItem('f-lab-tasks-v1') || '[]');
    if (!Array.isArray(saved)) return [];
    const ids = new Set();
    return saved.filter(task => {
      if (!task || typeof task.id !== 'string' || ids.has(task.id) || typeof task.title !== 'string' || !task.title.trim() || typeof task.description !== 'string' || !PRIORITIES.includes(task.priority) || typeof task.completed !== 'boolean') return false;
      ids.add(task.id); return true;
    });
  } catch { return []; }
}
