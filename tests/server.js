// Маленький статический сервер для сквозных тестов
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };

createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const file = normalize(join(root, path === '/' ? 'index.html' : path));
  const inside = file.startsWith(root.endsWith(sep) ? root : root + sep);
  if (!inside || !types[extname(file)] || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': `${types[extname(file)]}; charset=utf-8` });
  createReadStream(file).pipe(response);
}).listen(4173, '127.0.0.1');
