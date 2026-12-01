const required = (name) =>{
    const value = process.env[name];
    if(!value){
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

export const env = {
    port: Number(process.env.PORT) || 5000,
    mongoUri: required('MONGODB_URI'),
};