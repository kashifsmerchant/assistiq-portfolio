import type { Metadata } from 'next';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './globals.css';
import { DISCLAIMER, PRODUCT_NAME } from '@assistiq/contracts';

export const metadata: Metadata = {
  title: `${PRODUCT_NAME} — Personal Benefits Concierge`,
  description:
    'Agentic benefits concierge on the Helix platform — working prototype with a live governance x-ray, policy-as-code console, and eval dashboard. Portfolio case study by Kashif Merchant.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <div className="flex-1">{children}</div>
        <footer className="border-t border-navy-600 bg-navy-950 px-6 py-4">
          <p className="mx-auto max-w-6xl text-center text-xs leading-relaxed text-ink-3">
            {DISCLAIMER}
          </p>
        </footer>
      </body>
    </html>
  );
}
