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

    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',

    clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
};