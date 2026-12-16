import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import exit from 'node:process'
import {type Server} from 'node:http';

const originalConsoleLog = console.log;
const originalConsoleErr = console.error;

const today: string = new Date().toISOString().replace(':','ː');
const log: string = `./logs/fe-${today}.log`;

if (!fs.existsSync('./logs/')) {
    fs.mkdirSync('./logs/')
}

fs.writeFileSync(log, "");

console.log = function(...data: any[]) {
    const date = new Date().toISOString();
    originalConsoleLog(date, ...data);
    fs.appendFileSync(log, `[LOG][${date}] ${data.join(' ')}\n`)
}

console.error = function(...data: any[]) {
    const date = new Date().toISOString();
    originalConsoleErr(date, ...data);
    fs.appendFileSync(log, `[ERROR][${date}] ${data.join(' ')}\n`)
}
let index: Buffer;

console.log("Reading HTML file");
fs.readFile("./pages/index.html", (err: Error | null, data: Buffer<ArrayBufferLike>) => {
    if (err != null) {
        console.error(err.message);
        exit.exit('-1');
    }
    index = data;
    console.log("HTML file read");
});

const app: Express = express();

const myLogger = function (req: Request, res: Response, next: NextFunction) {
  console.log(req.method, req.ip, req.url);
  next();
};

app.use(myLogger);
app.use(express.static("static"));
app.use((req: Request, res: Response, next: NextFunction) => {
    req.headers['Access-Control-Allow-Origin'] = "*";
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
});

app.get('/', (req: Request, res: Response) => {
  res.status(200).contentType('html').send(index);
});


const server: Server = app.listen(49968, () => {
    console.log("Listening on:", server.address());
});