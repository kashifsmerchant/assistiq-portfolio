/**
 * Chrome-free layout for the hidden print-crisp visual capture routes.
 * No nav, no footer — the Playwright script clips to #capture.
 */
export default function VisualsLayout({ children }: { children: React.ReactNode }) {
  return <div className="w-max p-8">{children}</div>;
}
