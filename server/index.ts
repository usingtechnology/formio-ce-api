import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getProjectDir(): string {
  const parentDirName = path.basename(path.dirname(__dirname));
  return path.resolve(__dirname, parentDirName === 'dist' ? '../..' : '..');
}

async function main() {
  const app = express();
  const port = Number(process.env.PORT) || 3333;
  const isDev = process.env.NODE_ENV !== 'production';
  const projectDir = getProjectDir();
  const nextModule = await import('next/dist/server/next.js');
  const createNextServer = nextModule.default as unknown as (options: {
    dev: boolean;
    dir: string;
    hostname: string;
    port: number;
    webpack?: boolean;
  }) => {
    getRequestHandler(): (req: express.Request, res: express.Response) => Promise<void>;
    prepare(): Promise<void>;
  };
  const nextApp = createNextServer({
    dev: isDev,
    dir: projectDir,
    hostname: 'localhost',
    port,
    // Turbopack has been throwing dev-only performance.measure timestamp errors.
    webpack: isDev,
  });
  const handle = nextApp.getRequestHandler();

  await nextApp.prepare();
  app.use(express.json());

  // API and proxy routes mount before Next so they keep ownership of their paths.
  const { registerApiRoutes } = await import('./api-routes.js');
  const { registerFormioProxyRoutes } = await import('./formio-proxy-routes.js');
  registerApiRoutes(app);
  registerFormioProxyRoutes(app);

  app.all('*', (req, res) => handle(req, res));
  app.listen(port, () => {
    console.log(`App listening on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
