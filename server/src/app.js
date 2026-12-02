import express from 'express';

import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';

import { notFound, errorHandler } from './middleware/error.middleware.js';

import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import orderRoutes from './routes/order.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

import userRoutes from './routes/user.routes.js';

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.clientUrl }));

app.use(express.json({ limit: '10kb' }));


app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use(notFound);
app.use(errorHandler);