import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function config(phase: string): NextConfig {
  // agentRules: stops "next dev" writing AGENTS.md into the project
  const base: NextConfig = { output: 'export', trailingSlash: true, agentRules: false };
  // rewrites do not exist in a static export, and /api/ must not gain a slash on the way to Go
  if (phase !== PHASE_DEVELOPMENT_SERVER) return base;
  return {
    agentRules: false,
    trailingSlash: true,
    skipTrailingSlashRedirect: true,
    rewrites: async () => [{ source: '/api/:path*', destination: 'http://127.0.0.1:8000/api/:path*' }],
  };
}
