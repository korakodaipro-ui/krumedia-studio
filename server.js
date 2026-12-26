import { createServer } from 'node:http';
import next from 'next';

const port = Number(process.env.PORT) || 8080;
const hostname = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const dev = process.env.NODE_ENV !== 'production' && !process.env.K_SERVICE;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = createServer((req, res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      handle(req, res);
    });

    server.listen(port, hostname, () => {
      console.log(`Server listening on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start Next.js server:', err);
    process.exit(1);
  });
