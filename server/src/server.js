import {app} from './app.js';
import {env} from './config/env.js';
import {connectDB} from './config/db.js';


const start = async() =>{
    try{
        await connectDB(env.mongoUri);
        app.listen(env.port, ()=>{
            console.log(`Api running on port ${env.port}`);
        });
    }catch(error){
        console.error('Failed to start server:', error);
        process.exit(1);
    }

}
start();

