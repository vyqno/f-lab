import React, { useState } from 'react';
import usePersistentCounter from './hooks/usePersistentCounter.js';
import CounterDisplay from './components/CounterDisplay.jsx';
import CounterControls from './components/CounterControls.jsx';
import StepSelector from './components/StepSelector.jsx';
import StorageStatus from './components/StorageStatus.jsx';
export default function App() {
  const { count, saved, change, reset } = usePersistentCounter();
  const [step, setStep] = useState(1);
  return <div className="page-shell"><header><a className="brand" href="./"><span className="brand-mark" aria-hidden="true">±</span>Counter<span className="brand-detail">/ THE SIMPLE THINGS</span></a><span className="course">REACT COMPONENT LAB</span></header><main><section className="intro"><span className="eyebrow">A SMALL TOOL. A LITTLE MOMENTUM.</span><h1>A little more.<br/><em>A little less.</em></h1><p>One step at a time. A simple React counter<br className="desktop-break"/> that remembers where you are.</p></section><section className="counter-card" aria-label="Persistent counter"><div className="card-topline"><span className="eyebrow">COUNT AT YOUR OWN PACE</span><span className="live-label"><span/>READY WHEN YOU ARE</span></div><CounterDisplay count={count}/><CounterControls count={count} step={step} onChange={change} onReset={reset}/><StepSelector step={step} onStepChange={setStep}/></section><StorageStatus saved={saved}/><section className="details" aria-label="How it works"><div><span>01</span><h2>Choose your pace.</h2><p>Increase or decrease by a step that suits you.</p></div><div><span>02</span><h2>Keep your place.</h2><p>The count stays put, even after a refresh.</p></div><div><span>03</span><h2>Start fresh.</h2><p>Reset whenever you need a clean slate.</p></div></section></main><footer><span>BMSCE · FULL STACK DEVELOPMENT</span><span>Built with React components, hooks & localStorage.</span></footer></div>;
}
