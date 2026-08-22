import { DISCLAIMER, SUPPORT_LINE } from '@virtual-assistant/contracts';
import { SiteNav } from '../../components/site-nav';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-navy-600 bg-navy-950 px-6 py-4">
        <p className="mx-auto max-w-6xl text-center text-xs leading-relaxed text-ink-3">
          {DISCLAIMER}
        </p>
        <p className="mx-auto mt-1 max-w-6xl text-center font-mono text-[10px] text-ink-4">
          Synthetic member support line: {SUPPORT_LINE}
        </p>
      </footer>
    </div>
  );
}
