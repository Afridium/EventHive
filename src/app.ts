import express, { type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import config from './config/env';
import { authRouter } from './modules/auth/auth.route';
import { eventRoute } from './modules/event/events.route';
const app = express();

app.use(express.json());
app.use(cors());
app.use(cookieParser());

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/events', eventRoute);

app.get('/', (req: Request, res: Response) /* Request and Response ho0lo ekta type jeita Express provie kore */ => {
    res.status(200).json({
        status: "ok",
        message: "this is root route",
        author: "NGGG"
    }) //eibhabe amra status are message pathaite pari
})

export default app;