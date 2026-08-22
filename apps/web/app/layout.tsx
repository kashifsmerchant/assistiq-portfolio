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
import { PRODUCT_NAME } from '@virtual-assistant/contracts';

export const metadata: Metadata = {
  title: `${PRODUCT_NAME} — Personal Benefits Concierge`,
  description:
    'Agentic benefits concierge on the Agentic Platform — working prototype with a live governance x-ray, policy-as-code console, and eval dashboard. Portfolio case study by Kashif Merchant.',
};

/**
 * Root layout is deliberately bare: the (site) group adds nav + disclaimer
 * footer; /mockups/* and /visuals/* stay chrome-free for pixel-perfect
 * Playwright captures (Plan A11).
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
