import express, { Request, Response } from 'express';
import 'dotenv/config'
import compression from 'compression';
import cors from 'cors';

const PORT: number = Number(process.env.PORT) || 3001;
const HOSTNAME: string = process.env.HOSTNAME || '127.0.0.1';

const app = express();

app.use(compression());
app.use(cors())

app.get("/", (req: Request, res: Response) => {
    res.send("Hello world!");
});

app.listen(PORT, HOSTNAME, () => {
    console.log(`Server is up on ${HOSTNAME}:${PORT}`);
});
