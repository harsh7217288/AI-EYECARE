import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  const dispatchQuota = () =>
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));

  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    dispatchQuota();
  };

  const origConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    origConsoleError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (
      msg.includes('OverQuotaMapError') ||
      msg.includes('QuotaExceededError')
    ) {
      dispatchQuota();
    }
  };
}

createRoot(document.getElementById('root')!).render(<App />);
