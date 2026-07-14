/**
 * Chrome-free layout for the hidden phone-mockup capture routes.
 * No nav, no footer — the Playwright script clips to #capture.
 */
export default function MockupsLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen w-max items-start p-10">{children}</div>;
}
