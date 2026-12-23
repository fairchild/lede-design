import type { NextConfig } from 'next';

// This app sits inside Lede's repo, so Next is told which folder is its own.
const config: NextConfig = { turbopack: { root: import.meta.dirname } };

export default config;
