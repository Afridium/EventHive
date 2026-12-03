import type { NextFunction, Request, Response } from "express";
import { handleError } from "./errorHandler";

const generalErrorHandler = (error: any, req: Request, res: Response, next: NextFunction) =>{
    console.log(error.stack);

    if(res.headersSent){
        return next(error);
    }

    if(error.type === "entity.parse.failed"){
        return handleError(res, 400, "Validation Error", "body", "Invalid JSON in required field");
    }

    return handleError(res, 500, "Internal Server error");
}

const notFoundErrorHandler = (req: Request, res: Response) => {
    return handleError(res, 404, "Route not found", "path", `${req.method}, ${req.originalUrl} does not exists`);
}

export const globalErrorHandler = {
    generalErrorHandler,
    notFoundErrorHandler
}