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
import { UPLOAD_DIR } from './middleware/upload.middleware.js';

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

// Product photos. helmet blocks other sites from loading our files by default,
// so images are explicitly allowed to be shown by the web app on another port.
app.use(
    '/uploads',
    express.static(UPLOAD_DIR, {
        setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
    })
);

app.use(notFound);
app.use(errorHandler);