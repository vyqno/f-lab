import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { loadTasks, selectTasks, summarize } from './taskUtils.js';
async function add(user, title, priority = 'Medium') {
  await user.type(screen.getByLabelText('Task title'), title);
  await user.type(screen.getByLabelText('Description'), `Details for ${title}`);
  await user.selectOptions(screen.getByLabelText('Priority'), priority);
  await user.click(screen.getByRole('button', { name: 'Add task' }));
}
describe('Task Tracker', () => {
  it('starts safely with an empty dashboard', () => { render(<App />); expect(screen.getByTestId('total')).toHaveTextContent('0'); expect(screen.getByTestId('percentage')).toHaveTextContent('0%'); });
  it('adds, completes, reopens, filters, deletes, and persists tasks', async () => {
    const user = userEvent.setup(); const view = render(<App />);
    await add(user, 'Write code', 'High'); await add(user, 'Read notes', 'Low');
    expect(screen.getByTestId('total')).toHaveTextContent('2');
    await user.click(screen.getByRole('checkbox', { name: 'Mark as completed: Write code' }));
    expect(screen.getByText('Write code').closest('li')).toHaveClass('is-complete');
    expect(screen.getByTestId('completed')).toHaveTextContent('1'); expect(screen.getByTestId('percentage')).toHaveTextContent('50%');
    const filters = within(screen.getByRole('group', {name: 'Filter by status'}));
    await user.click(filters.getByRole('button', { name: 'Pending', exact: true }));
    expect(screen.queryByText('Write code')).not.toBeInTheDocument(); expect(screen.getByText('Read notes')).toBeVisible(); expect(screen.getByTestId('total')).toHaveTextContent('2');
    await user.click(filters.getByRole('button', { name: 'Completed', exact: true }));
    expect(screen.getByText('Write code')).toBeVisible(); expect(screen.queryByText('Read notes')).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Mark as pending: Write code' }));
    expect(screen.getByTestId('completed')).toHaveTextContent('0');
    await user.click(filters.getByRole('button', { name: 'All', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Delete task: Read notes' }));
    expect(screen.getByTestId('total')).toHaveTextContent('1');
    view.unmount(); render(<App />); expect(screen.getByText('Write code')).toBeVisible();
  });
  it('sorts by High, Medium, Low and restores insertion order', async () => {
    const user = userEvent.setup(); render(<App />);
    await add(user, 'Low task', 'Low'); await add(user, 'High task', 'High'); await add(user, 'Medium task');
    await user.click(screen.getByRole('button', { name: 'Sort by priority' }));
    const names = () => within(screen.getByRole('list', { name: 'Tasks' })).getAllByRole('heading').map(el => el.textContent);
    expect(names()).toEqual(['High task', 'Medium task', 'Low task']);
    await user.click(screen.getByRole('button', { name: 'Priority: High → Low' }));
    expect(names()).toEqual(['Low task', 'High task', 'Medium task']);
  });
  it('rejects whitespace-only tasks', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.type(screen.getByLabelText('Task title'), '   '); await user.type(screen.getByLabelText('Description'), '   ');
    await user.click(screen.getByRole('button', {name:'Add task'}));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a title and description.'); expect(screen.getByTestId('total')).toHaveTextContent('0');
  });
  it('recovers from corrupt storage and ignores malformed records', () => {
    localStorage.setItem('f-lab-tasks-v1', 'invalid'); expect(loadTasks(localStorage)).toEqual([]);
    localStorage.setItem('f-lab-tasks-v1', JSON.stringify([null, {title:'Invalid'}])); expect(loadTasks(localStorage)).toEqual([]);
  });
  it('does not mutate task state when sorting and handles zero totals', () => {
    const tasks = [{id:'1', priority:'Low',completed:false},{id:'2',priority:'High',completed:true}];
    expect(selectTasks(tasks,'All',true).map(t=>t.id)).toEqual(['2','1']); expect(tasks[0].id).toBe('1');
    expect(summarize([])).toEqual({total:0,completed:0,percentage:0});
  });
});
