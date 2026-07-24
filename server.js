const https = require("https");
const fs = require("fs");
const path = require("path");

const mimeTypes = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon"
};

https.createServer({
    key: fs.readFileSync("localhost+3-key.pem"),
    cert: fs.readFileSync("localhost+3.pem")
}, (req, res) => {

    let file = req.url === "/" ? "/index.html" : req.url;

    file = path.join(__dirname, file);

    fs.readFile(file, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end("Not found");
            return;
        }

        const ext = path.extname(file).toLowerCase();

        // res.writeHead(200, {
        //     "Content-Type": mimeTypes[ext] || "application/octet-stream"
        // });

        const headers = {
            "Content-Type": mimeTypes[ext] || "application/octet-stream"
        };

        // Never cache service worker
        if (req.url === "/sw.js") {
            headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
        }

        // Always check for latest HTML
        else if (ext === ".html") {
            headers["Cache-Control"] = "no-cache";
        }

        // JS/CSS can be cached briefly
        else if (ext === ".js" || ext === ".css") {
            headers["Cache-Control"] = "no-cache";
        }

        res.writeHead(200, headers);

        res.end(data);
    });

}).listen(8443, () => {
    console.log("https://192.168.0.103:8443");
});