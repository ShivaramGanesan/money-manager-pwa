const https = require("https");
const fs = require("fs");
const path = require("path");

https.createServer({
    key: fs.readFileSync("localhost+3-key.pem"),
    cert: fs.readFileSync("localhost+3.pem")
}, (req, res) => {
    // if (req.url === '/sw.js') {
    //   res.writeHead(200, {
    //     'Content-Type': 'application/javascript'
    //   });

    //   fs.createReadStream('sw.js').pipe(res);
    //   return;
    // }

    let file = req.url === "/" ? "/index.html" : req.url;

    file = path.join(__dirname, file);

    fs.readFile(file, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end();
            return;
        }

        res.end(data);
    });

}).listen(8443, () => {
    console.log("https://192.168.0.103:8443");
});