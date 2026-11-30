import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from 'jsonwebtoken';
import config from "../config/env";
import { pool } from "../config/db";

export const authMiddleware = (...roles: any) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const header = req.headers.authorization;
        if (!header) {
            return res.status(401).json({ message: "Unauthorized hehe" })
        }
        try {
            const token = header.startsWith("Bearer ") ? header.split(' ')[1] : header;
            if (!token) {
                return res.status(401).json({ message: "Unauthorized" })
            }
            const decode = jwt.verify(token as string, config.JWT_SECRET) as JwtPayload;
            const findUser = await pool.query(`
            SELECT * FROM users WHERE id = $1
            `, [decode.id]);
            if (findUser.rowCount === 0) {
                res.status(404).json({
                    success: false,
                    message: "User not found"
                })
            }
            if(roles.length && !roles.includes(findUser.rows[0].role)){
                return res.status(401).json({ message: "Unauthorized" })
            }
            req.user = decode;
            next();
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token"
            })
        }
    }
}