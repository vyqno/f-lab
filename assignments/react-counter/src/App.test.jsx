import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { parseSavedCount, STORAGE_KEY } from './hooks/usePersistentCounter.js';
afterEach(() => vi.restoreAllMocks());
const count = () => screen.getByLabelText('Current count');
describe('persistent component counter', () => {
  it('starts at zero; increases, decreases and resets', async () => {
    const user=userEvent.setup(); render(<App/>); expect(count()).toHaveTextContent(/^0$/);
    expect(screen.getByRole('button',{name:'Reset to zero'})).toBeDisabled();
    await user.click(screen.getByRole('button',{name:'Increase by 1'})); expect(count()).toHaveTextContent(/^1$/);
    await user.click(screen.getByRole('button',{name:'Decrease by 1'}));
    await user.click(screen.getByRole('button',{name:'Decrease by 1'})); expect(count()).toHaveTextContent(/^-1$/);
    await user.click(screen.getByRole('button',{name:'Reset to zero'})); expect(count()).toHaveTextContent(/^0$/);
  });
  it('restores the count after an unmount/remount, like refresh', async () => {
    const user=userEvent.setup(); const view=render(<App/>);
    await user.click(screen.getByRole('button',{name:'Increase by 1'}));
    expect(localStorage.getItem(STORAGE_KEY)).toBe('1'); view.unmount(); render(<App/>); expect(count()).toHaveTextContent(/^1$/);
  });
  it('uses a custom step and keeps the last valid step for invalid input', async () => {
    const user=userEvent.setup(); render(<App/>); const input=screen.getByLabelText('Make each step count.');
    await user.clear(input); await user.type(input,'5');
    await user.click(screen.getByRole('button',{name:'Increase by 5'})); expect(count()).toHaveTextContent(/^5$/);
    fireEvent.change(input,{target:{value:'-2'}}); expect(input).toHaveAttribute('aria-invalid','true');
    await user.click(screen.getByRole('button',{name:'Decrease by 5'})); expect(count()).toHaveTextContent(/^0$/);
    fireEvent.change(input,{target:{value:'1.5'}}); expect(input).toHaveAttribute('aria-invalid','true');
    fireEvent.change(input,{target:{value:'1001'}}); expect(input).toHaveAttribute('aria-invalid','true');
  });
  it('restores negative and zero counts correctly', () => {
    localStorage.setItem(STORAGE_KEY,'-25'); const view=render(<App/>); expect(count()).toHaveTextContent(/^-25$/);
    view.unmount(); localStorage.setItem(STORAGE_KEY,'0'); render(<App/>); expect(count()).toHaveTextContent(/^0$/);
  });
  it('recovers from corrupt, fractional, unsafe or wrong-type stored values', () => {
    for(const value of ['oops','null','{}','"5"','1.5','9007199254740992']) expect(parseSavedCount(value)).toBe(0);
    expect(parseSavedCount('-7')).toBe(-7); localStorage.setItem(STORAGE_KEY,'oops'); render(<App/>); expect(count()).toHaveTextContent(/^0$/);
  });
  it('stays usable when storage reads and writes fail', async () => {
    vi.spyOn(Object.getPrototypeOf(localStorage),'getItem').mockImplementation(()=>{throw new Error('blocked');});
    vi.spyOn(Object.getPrototypeOf(localStorage),'setItem').mockImplementation(()=>{throw new Error('full');});
    const user=userEvent.setup(); render(<App/>); expect(screen.getByText('This session only.')).toBeVisible();
    await user.click(screen.getByRole('button',{name:'Increase by 1'})); expect(count()).toHaveTextContent(/^1$/);
  });
  it('synchronizes changes from another tab', () => {
    render(<App/>); fireEvent(window,new StorageEvent('storage',{key:STORAGE_KEY,newValue:'12'})); expect(count()).toHaveTextContent(/^12$/);
    fireEvent(window,new StorageEvent('storage',{key:'other-key',newValue:'55'})); expect(count()).toHaveTextContent(/^12$/);
    fireEvent(window,new StorageEvent('storage',{key:null,newValue:null})); expect(count()).toHaveTextContent(/^0$/);
  });
  it('disables unsafe arithmetic at integer boundaries', () => {
    localStorage.setItem(STORAGE_KEY,String(Number.MAX_SAFE_INTEGER)); const view=render(<App/>);
    expect(screen.getByRole('button',{name:'Increase by 1'})).toBeDisabled();
    view.unmount(); localStorage.setItem(STORAGE_KEY,String(Number.MIN_SAFE_INTEGER)); render(<App/>);
    expect(screen.getByRole('button',{name:'Decrease by 1'})).toBeDisabled();
  });
});
