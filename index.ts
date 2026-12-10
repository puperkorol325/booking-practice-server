import express from 'express';
import 'dotenv/config'
import compression from 'compression';
import cors from 'cors';
import appRouter from './routes';
import { connectPocketBase } from './lib/pocketbase';
import jwt from "jsonwebtoken";

const PORT: number = Number(process.env.PORT) || 3001;
const HOSTNAME: string = process.env.HOSTNAME || '127.0.0.1';

const app = express();

app.use(compression());
app.use(cors());
app.use(express.json());

app.use(appRouter);

async function start(): Promise<void> {
    await connectPocketBase();

    app.listen(PORT, HOSTNAME, () => {
        console.log(`Server is up on ${HOSTNAME}:${PORT}`);
    });
}

start().catch((error: unknown) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});
