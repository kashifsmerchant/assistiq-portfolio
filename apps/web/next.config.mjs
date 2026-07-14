/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@assistiq/contracts',
    '@assistiq/design-tokens',
    '@assistiq/agent-engine',
    '@assistiq/mock-apis',
  ],
};

export default nextConfig;
