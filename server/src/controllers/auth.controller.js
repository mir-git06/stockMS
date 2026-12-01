import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import {env} from '../config/env.js';
import {User} from '../models/user.model.js';

import { ApiError } from '../utils/ApiError.js';

export const login = async(req, res) =>{
    const {email, password} = req.body;

    const user = await User.findOne({email}).select('+passwordHash');

    const isMatch = user && (await bcrypt.compare(password, user.passwordHash));

    if(!isMatch){
        throw new ApiError(401, 'Invalid email or password');
    }

    const token = jwt.sign({id:user._id, role:user.role}, env.jwtSecret, {expiresIn: env.jwtExpiresIn});

    res.json({token,
        user:{
            id:user._id,
            name:user.name, 
            email:user.email,
            role:user.role
        },
});
}

export const getMe = (req, res) => {
    const { _id, name, email, role } = req.user;
    res.json({ user: { id: _id, name, email, role } });
  };