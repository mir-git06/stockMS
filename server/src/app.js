import express from 'express';
import {notFound, errorHandler} from './middleware/error.middleware.js';

import authRoutes from './routes/auth.routes.js';

import productRoutes from './routes/product.routes.js';

export const app = express();

app.use(express.json({limit: '10kb'}));


app.get('/api/health',(req, res) =>{
    res.json({status: 'ok'});
});
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

app.use(notFound);
app.use(errorHandler);