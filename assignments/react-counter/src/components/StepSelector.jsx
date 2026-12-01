import React, { useState } from 'react';
export default function StepSelector({ step, onStepChange }) {
  const [draft, setDraft] = useState(String(step));
  const parsed = Number(draft);
  const valid = draft.trim() !== '' && Number.isInteger(parsed) && parsed >= 1 && parsed <= 1000;
  function update(value) {
    setDraft(value);
    const number = Number(value);
    if (value.trim() && Number.isInteger(number) && number >= 1 && number <= 1000) onStepChange(number);
  }
  return <div className="step-section"><div><label htmlFor="step">Make each step count.</label><p>Choose how much to add or subtract.</p></div><div className="step-input"><input id="step" type="number" inputMode="numeric" min="1" max="1000" step="1" value={draft} onChange={e => update(e.target.value)} aria-invalid={!valid} aria-describedby="step-help"/><span>per click</span></div><p id="step-help" className={valid ? 'hint' : 'error'}>{valid ? 'Whole numbers, from 1 to 1,000.' : `Enter a whole number from 1 to 1,000. Using ${step} until corrected.`}</p></div>;
}
