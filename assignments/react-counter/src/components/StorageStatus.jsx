import React from 'react';
export default function StorageStatus({ saved }) {
  return <div className={`storage-status ${saved ? '' : 'warning'}`} role="status"><span className="status-dot" aria-hidden="true"/><div><strong>{saved ? 'Right where you left it.' : 'This session only.'}</strong><p>{saved ? 'Your count is saved in this browser. Refresh the page and pick up where you stopped.' : 'Browser storage is unavailable. Your count works now, but may reset when you refresh.'}</p></div></div>;
}
