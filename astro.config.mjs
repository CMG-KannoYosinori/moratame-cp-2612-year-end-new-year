import { defineConfig } from 'astro/config';

// 公開先はサブディレクトリでも、HTML からの相対パス（css/ img/ js/）で届く。
// login は /login/ ではなく login.html として出す。
export default defineConfig({
  compressHTML: false,
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
});
