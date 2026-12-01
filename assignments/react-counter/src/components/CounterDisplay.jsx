import React from 'react';
export default function CounterDisplay({ count }) {
  return <div className="counter-display"><span className="eyebrow">YOUR CURRENT COUNT</span><output aria-label="Current count" aria-live="polite" aria-atomic="true">{count}</output><span className="count-caption">{count === 0 ? 'A fresh place to begin.' : count > 0 ? 'A little further than before.' : 'Sometimes, less is more.'}</span></div>;
}
