import express, { type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import config from './config/env';
const app = express();

app.use(express.json());
app.use(cors());
app.use(cookieParser());

//API
//app.use('/api/v1/auth');
// app.use('/api/v1/booking');
// app.use('/api/v1/event');

app.get("/", (req: Request, res:Response) => {
    res.send({
        message: "Server is working so far"
    });
})

app.listen(config.port, () => {
    console.log(`Server is running at the port ${config.port}`);
})