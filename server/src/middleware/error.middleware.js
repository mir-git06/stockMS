import {ApiError} from '../utils/ApiError.js';

export const notFound = (req, res, next) =>{
    next(new ApiError(404, `Route not found:  ${req.originalUrl}`));
};
if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    const label = field === 'variants.sku' ? 'SKU' : field;
    err = new ApiError(409, `This ${label} is already in use`);
}

export const errorHandler = (err, req, res, next) =>{
   
    const statusCode = err.statusCode || 500;
    if(statusCode === 500) console.error(err);

    res.status(statusCode).json({
        message:statusCode === 500 ? 'Internal Server Error' : err.message,
    });

};