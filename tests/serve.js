/* Tiny local server for testing.  Run: node tests/serve.js  then open http://localhost:5173 */
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, "..");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
http.createServer((request, response) => {
  const name = new URL(request.url, "http://localhost").pathname;
  const file = path.join(root, name === "/" ? "index.html" : name);
  const type = types[path.extname(file)];
  if (!type || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return response.writeHead(404).end("Not found");
  response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }).end(fs.readFileSync(file));
}).listen(5173, "127.0.0.1", () => console.log("PennyWise is at http://localhost:5173"));
