/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Disable static optimization for pages that have hydration issues
    staticPageGenerationTimeout: 1000,
  },
  // Suppress hydration warnings for development
  reactStrictMode: true,
  // Add webpack configuration to handle client-side rendering
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      }
    }
    return config
  },
};

export default nextConfig;
