const http = require('http');
const fs = require('fs');
const path = require('path');

const host = '127.0.0.1';
const port = 5173;

http.createServer((request, response) => {
  if (request.url === '/images/logo.jpeg') {
    fs.readFile(path.join(__dirname, 'images', 'logo.jpeg'), (error, content) => {
      if (error) { response.writeHead(404); response.end(); return; }
      response.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-cache' });
      response.end(content);
    });
    return;
  }

  const file = path.join(__dirname, 'demo.html');
  fs.readFile(file, (error, content) => {
    if (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain' });
      response.end('Unable to load the demo');
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(content);
  });
}).listen(port, host, () => {
  console.log(`SEBSAL demo: http://${host}:${port}`);
});
