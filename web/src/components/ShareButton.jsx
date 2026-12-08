import { useState } from 'react';

export default function ShareButton({ url, label = 'Copy read-only link', variant = 'btn--ghost' }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const target = url || window.location.href;
    try {
      await navigator.clipboard.writeText(target);
    } catch {
      const field = document.createElement('textarea');
      field.value = target;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      document.body.removeChild(field);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  return (
    <button type="button" className={`btn ${variant}`} onClick={copy}>
      {copied ? 'Link copied' : label}
    </button>
  );
}
