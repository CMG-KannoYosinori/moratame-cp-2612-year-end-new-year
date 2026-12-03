import { defineConfig } from 'astro/config';

// public/ の CSS は <link> で配るだけで Vite のモジュールに入らない。
// 保存しても「対応するモジュールがない」として無視されるので、ここで再読み込みする。
function reloadPublicCss() {
  return {
    name: 'reload-public-css',
    configureServer(server) {
      let timer;
      const reload = (file) => {
        const path = file.replaceAll('\\', '/');
        if (!path.includes('/public/css/') || !path.endsWith('.css')) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          const hot = server.environments?.client?.hot ?? server.ws;
          hot.send({ type: 'full-reload', path: '*' });
        }, 80);
      };
      server.watcher.on('change', reload);
      server.watcher.on('add', reload);
    },
  };
}

// 公開先はサブディレクトリでも、HTML からの相対パス（css/ img/ js/）で届く。
// login は /login/ ではなく login.html として出す。
export default defineConfig({
  compressHTML: false,
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  vite: {
    plugins: [reloadPublicCss()],
  },
});
