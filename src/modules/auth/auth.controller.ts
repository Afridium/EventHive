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
    } catch (error) {
        res.status(400).json({
            "success": false,
            "message": "Sign Up Failed",
            "error": error
        })
    }
}

const signInUser = async(req: Request, res:Response) => {
    try{
        const result = await authService.signInUserInDb(req.body);
        res.status(200).json({
            "success": true,
            "message": "Login Successful",
            "token": result.token,
            "data": result.user.rows[0]
        })
    }catch(error){
         res.status(400).json({
            "success": false,
            "message": "Sign Up Failed",
            "error": error
        })
    }
}

export const authController = {
    signUpUser,
    signInUser
}