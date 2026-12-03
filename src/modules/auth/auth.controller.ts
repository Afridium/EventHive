import type { Request, Response } from "express";
import { authService } from "./auth.service";
import { handleError } from "../../utils/errorHandler";

const signUpUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.createUserInDB(req.body);
        res.status(201).json({
            "success": true,
            "message": "User registered successfully",
            "data": result.rows[0]
        })
    } catch (error: any) {
        if (error.message === "Invalid_Name") {
            return handleError(res, 400, "Validation Error", "name", "Name Required");
        }
        if(error.message === "Invalid_Email"){
            return handleError(res, 400, "Validation Error", "email", "Email Required");
        }
        if(error.message === "Invalid_Password"){
            return handleError(res, 400, "Validation Error", "password", "Password Required");
        }
        if(error.message === "Invalid_Role"){
            return handleError(res, 400, "Validation Error", "role", "Role must be either attendee or organizer");
        }
        if(error.code === "22001"){
            return handleError(res, 400, "Validation Error", "body", "Name must be at most 64 characters and email at most 255 characters");
        }
        if(error.code === "23505"){
            return handleError(res, 409, "Conflict", "email", "Email is already registered");
        }
        handleError(res, 500, "Internal Server Error");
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
        if(error.message === "Invalid_Email"){
            return handleError(res, 400, "Validation Error", "email", "Email Required");
        }
        if(error.message === "Invalid_Password"){
            return handleError(res, 400, "Validation Error", "password", "Password Required");
        }
        if(error.message === "No_User_Found_With_This_Email"){
            return handleError(res, 404, "Not Found", "email", "No user found with this email");
        }
        if(error.message === "Invalid_Credentials"){
            return handleError(res, 401, "Validation Error", "password", "Password doesnt match");
        }
        handleError(res, 500, "Internal Server Error");
    }
}

export const authController = {
    signUpUser,
    signInUser
}