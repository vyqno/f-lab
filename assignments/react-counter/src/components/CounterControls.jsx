import React from 'react';
export default function CounterControls({ count, step, onChange, onReset }) {
  return <div className="controls"><div className="adjustments"><button type="button" className="adjust subtract" aria-label={`Decrease by ${step}`} disabled={!Number.isSafeInteger(count - step)} onClick={() => onChange(-step)}><span aria-hidden="true">−</span>Decrease</button><button type="button" className="adjust add" aria-label={`Increase by ${step}`} disabled={!Number.isSafeInteger(count + step)} onClick={() => onChange(step)}><span aria-hidden="true">+</span>Increase</button></div><button type="button" className="reset" onClick={onReset} disabled={count === 0}>Reset to zero</button></div>;
}
