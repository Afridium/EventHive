import type { Request, Response } from "express";
import { authService } from "./auth.service";

const signUpUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.createUserInDB(req.body);
        res.status(201).json({
            "success": true,
            "message": "User registered successfully",
            "data": result.rows[0]
        })
    } catch (error: any) {
        if (error.message === "Validation") {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }
        if (error.code === "22001") {
            return res.status(400).json({
                success: false,
                message: "Name must be at most 64 characters and email at most 255 characters",
            });
        }
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Email already registered",
            });
        }
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
}

const signInUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.signInUserInDb(req.body);
        return res.status(200).json({
            "success": true,
            "message": "Login Successful",
            "data": {
                "token": result.token,
                "id": result.user.rows[0].id,
                "name": result.user.rows[0].name,
                "email": result.user.rows[0].email,
                "role": result.user.rows[0].role
            }
        })
    } catch (error: any) {
        if(error.message === "Validation"){
            return res.status(400).json({
                "success": false,
                "message": "Email and password are required"
            })
        }
        if(error.message === "Invalid_Credentials"){
            return res.status(401).json({
                "success": false,
                "message": "Invalid email or password"
            })
        }
        return res.status(500).json({
            "success":false,
            "message": "Internal Server Error"
        })
    }
}

export const authController = {
    signUpUser,
    signInUser
}