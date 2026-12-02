import {ApiError} from '../utils/ApiError.js';

export const notFound = (req, res, next) =>{
    next(new ApiError(404, `Route not found:  ${req.originalUrl}`));
};


export const errorHandler = (err, req, res, next) =>{

    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern || {})[0];
        const label = field === 'variants.sku' ? 'SKU' : field;
        err = new ApiError(409, `This ${label} is already in use`);
    }

    // Upload problems from multer (for example a file that is too large)
    if (err.name === 'MulterError') {
        const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 2 MB or smaller' : 'Invalid upload';
        err = new ApiError(400, message);
    }
   
    const statusCode = err.statusCode || 500;
    if(statusCode === 500) console.error(err);

    res.status(statusCode).json({
        message:statusCode === 500 ? 'Internal Server Error' : err.message,
    });

};