import type { NextConfig } from 'next';

// GitHub Pages（プロジェクトサイト）配信時はリポジトリ名がパスの先頭に付く。
// Actions のビルド時に GITHUB_PAGES=true を渡して basePath を切り替える。
const isGitHubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  trailingSlash: true,
  basePath: isGitHubPages ? '/recruit-dashboard-demo' : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
