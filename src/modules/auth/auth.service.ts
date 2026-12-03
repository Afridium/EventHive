
import bcrypt from 'bcrypt';
import type { IUsers } from './auth.interface';
import { pool } from '../../config/db';
import jwt, { type SignOptions } from 'jsonwebtoken';
import config from '../../config/env';
const createUserInDB = async(payload: IUsers) => {
    const {name, email, password, role} = payload;
    if (typeof name !== "string" || name.trim() === "") {
        throw new Error("Invalid_Name")
    };
    if (typeof email !== "string" || email.trim() === "") {
        throw new Error("Invalid_Email");
    }
    if (typeof password !== "string" || password.trim() === "") {
        throw new Error("Invalid_Password");
    }
    if (role !== undefined && role !== "attendee" && role !== "organizer") {
        throw new Error("Invalid_Role");
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
        `, [name, email.trim().toLowerCase(), hashedPassword, role]);
        delete result.rows[0].password;
    return result;
}

const signInUserInDb = async(payload: {email: string, password: string}) =>{
    //check if the user exists
    //check if the password exists
    //generate jwt token if all exists
    const {email, password} = payload;
    if (typeof email !== "string" || email.trim() === "") {
        throw new Error("Invalid_Email");
    }
    if (typeof password !== "string" || password.trim() === "") {
        throw new Error("Invalid_Password");
    }
    const user = await pool.query(`
        SELECT id, name, email, password, role FROM users WHERE email = $1
        `, [email.trim().toLowerCase()])
    
        if(user.rowCount === 0){
            throw new Error("No_User_Found_With_This_Email");
        }
        const checkPassword = await bcrypt.compareSync(password, user.rows[0].password);
        if(!checkPassword){
            throw new Error("Invalid_Credentials");
        }
        const jwtPayload = {
            id: user.rows[0].id,
            role: user.rows[0].role
        }
        const token = jwt.sign(jwtPayload, config.JWT_SECRET, {expiresIn: config.JWT_EXPIRES_IN});
        delete user.rows[0].password;
        return {token, user};
        
}

export const authService = {
    createUserInDB,
    signInUserInDb
}