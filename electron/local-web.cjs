const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { pipeline } = require("node:stream");

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json",
    ".wasm": "application/wasm",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".txt": "text/plain; charset=utf-8",
    ".traineddata": "application/octet-stream",
    ".onnx": "application/octet-stream"
};

function startLocalWeb(distRoot, port = 4173) {
    const root = path.resolve(distRoot);
    const index = path.join(root, "index.html");
    if (!fs.existsSync(index)) {
        throw new Error("NEXUS build is missing. Run npm run build before starting.");
    }
    const realRoot = fs.realpathSync(root);

    const server = http.createServer((req, res) => {
        function fail(status, message) {
            res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8",
                "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
            res.end(req.method === "HEAD" ? undefined : message);
        }

        if (!["localhost:" + port, "127.0.0.1:" + port, "[::1]:" + port].includes(req.headers.host)) {
            fail(403, "Forbidden");
            return;
        }
        if (!["GET", "HEAD"].includes(req.method)) {
            res.setHeader("Allow", "GET, HEAD");
            fail(405, "Method not allowed");
            return;
        }

        try {
            if (typeof req.url !== "string" || !req.url.startsWith("/") || req.url.startsWith("//")) {
                return fail(400, "Bad request");
            }
            // Decode raw pathname before normalizing so encoded traversal is also rejected.
            const raw = req.url.split("?")[0];
            const decoded = decodeURIComponent(raw);
            const segments = decoded.split("/");
            if (/[\\:\x00]/.test(decoded) || segments.includes("..")) {
                return fail(403, "Forbidden");
            }
            let file = path.resolve(root, "." + decoded);
            if (file === root) file = index;

            const contained = candidate => {
                const rel = path.relative(realRoot, fs.realpathSync(candidate));
                return !path.isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + path.sep);
            };
            let stat;
            try { stat = fs.statSync(file); } catch { stat = null; }

            if (!stat?.isFile()) {
                // SPA navigation only; missing assets must never receive HTML.
                if (!path.extname(decoded) && (req.headers.accept || "").includes("text/html")) {
                    file = index;
                    stat = fs.statSync(file);
                } else {
                    return fail(404, "Not found");
                }
            }
            if (!contained(file)) return fail(403, "Forbidden");
            const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
            res.writeHead(200, {
                "Content-Type": type,
                "Content-Length": stat.size,
                "Cache-Control": "no-cache",
                "X-Content-Type-Options": "nosniff"
            });
            if (req.method === "HEAD") return res.end();
            pipeline(fs.createReadStream(file), res, error => {
                if (error && !res.destroyed) res.destroy(error);
            });
        } catch (error) {
            if (!res.headersSent) fail(error instanceof URIError ? 400 : 500, "Unable to serve file");
            else res.destroy();
        }
    });

    return new Promise((resolve, reject) => {
        server.once("error", error => {
            reject(error.code === "EADDRINUSE"
                ? new Error("Port 4173 is in use. Close the old NEXUS Web Server and restart.")
                : error);
        });
        server.listen(port, "127.0.0.1", () => resolve(server));
    });
}

module.exports = { startLocalWeb };
