/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@virtual-assistant/contracts',
    '@virtual-assistant/design-tokens',
    '@virtual-assistant/agent-engine',
    '@virtual-assistant/mock-apis',
  ],
};

export default nextConfig;
