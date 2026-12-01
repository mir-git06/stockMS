import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import {env} from '../config/env.js';
import {connectDB} from '../config/db.js';
import {User} from '../models/user.model.js';

const users = [
    {name:'Admin User', email:'admin@stockms.com', password:'Admin@123', role:'admin'},
    {name:'Staff User', email:'staff@stockms.com', password:'Staff@123', role:'staff'},
];

const seed = async() =>{
    try{
        await connectDB(env.mongoUri);

        for(const {password, ...data} of users){
            if(await User.exists({email: data.email})){
                console.log(`Skipped (already exists): ${data.email}`);
                continue;
            }

            const passwordHash = await bcrypt.hash(password, 10);
            await User.create({...data, passwordHash});
            console.log(`Created: ${data.email}`);
        }
    }catch(error){
        console.error('Seed Failed:', error);
        process.exitCode = 1;
    }finally{
        await mongoose.disconnect();
    }
};

seed();