import type { Response } from "express";

export const handleError =(
    res: Response,
    status: number,
    message: string,
    field?: string,
    fieldMessage?:string
) => {
    const body: any = {success: false, message};
    if(field){
        body.errors = [
            {
                field,
                message: fieldMessage
            }
        ]
    }
    return res.status(status).json(body);
}