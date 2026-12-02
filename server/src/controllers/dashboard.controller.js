import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';

const TIMEZONE = 'Asia/Kolkata';
const DAY = 24 * 60 * 60 * 1000;

// 1. Sizes whose stock is at or below their own low-stock level
const getLowStock = () =>
    Product.aggregate([
        { $match: { isActive: true } },
        { $unwind: '$variants' },
        { $match: { $expr: { $lte: ['$variants.stock', '$variants.lowStockLevel'] } } },
        {
            $project: {
                _id: 0,
                name: 1,
                sku: '$variants.sku',
                size: '$variants.size',
                unit: '$variants.unit',
                stock: '$variants.stock',
                lowStockLevel: '$variants.lowStockLevel',
            },
        },
        { $sort: { stock: 1 } },
    ]);

// 2. Orders and revenue per day for the last 7 days.
// Pass a user id to count only that user's orders.
const getLast7Days = async (userId) => {
    const match = { status: 'placed', createdAt: { $gte: new Date(Date.now() - 7 * DAY) } };
    if (userId) match.createdBy = userId;

    // Group the placed (not cancelled) orders by day
    const rows = await Order.aggregate([
        { $match: match },
        {
            $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
                orders: { $sum: 1 },
                revenue: { $sum: '$totalAmount' },
            },
        },
    ]);

    // Build all 7 days, using 0 for days that had no orders
    const result = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date(Date.now() - i * DAY).toLocaleDateString('en-CA', { timeZone: TIMEZONE });
        const row = rows.find((r) => r._id === date);
        result.push({ date, orders: row ? row.orders : 0, revenue: row ? row.revenue : 0 });
    }
    return result;
};

// 3. All-time orders and revenue (cancelled orders are not counted).
// Pass a user id to count only that user's orders.
const getAllTime = async (userId) => {
    const match = { status: 'placed' };
    if (userId) match.createdBy = userId;

    const [row] = await Order.aggregate([
        { $match: match },
        { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
    ]);
    return { orders: row ? row.orders : 0, revenue: row ? row.revenue : 0 };
};

export const getDashboard = async (req, res) => {
    // Admin: everything. Low-stock sizes and all sales.
    if (req.user.role === 'admin') {
        const [lowStock, last7Days, allTime] = await Promise.all([
            getLowStock(),
            getLast7Days(),
            getAllTime(),
        ]);
        return res.json({ lowStock, last7Days, allTime });
    }

    // Staff: only their own sales
    const [last7Days, allTime] = await Promise.all([
        getLast7Days(req.user._id),
        getAllTime(req.user._id),
    ]);
    res.json({ last7Days, allTime });
};
