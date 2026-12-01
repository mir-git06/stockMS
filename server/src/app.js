import express from 'express';
import {notFound, errorHandler} from './middleware/error.middleware.js';

import authRoutes from './routes/auth.routes.js';

export const app = express();

app.use(express.json({limit: '10kb'}));


app.get('/api/health',(req, res) =>{
    res.json({status: 'ok'});
});
app.use('/api/auth', authRoutes);

app.use(notFound);
app.use(errorHandler);