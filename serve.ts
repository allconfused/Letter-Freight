import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./game/', import.meta.url)));
const contentTypes = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

export function createGameServer() {
  return createServer((request, response) => {
    let filename: string;
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      filename = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!filename.startsWith(root + sep) || !statSync(filename).isFile()) throw new Error('Missing file');
    } catch {
      response.writeHead(404).end('File not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(filename) as keyof typeof contentTypes] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    createReadStream(filename).pipe(response);
  });
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 8080);
  createGameServer().listen(port, '127.0.0.1', () => console.log(`Letter Freight at http://127.0.0.1:${port}`));
}
