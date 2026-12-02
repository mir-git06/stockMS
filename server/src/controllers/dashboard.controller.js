import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';

const TIMEZONE = 'Asia/Kolkata';
const DAY = 24 * 60 * 60 * 1000;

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

const getLast7Days = async (userId) => {
    const match = { status: 'placed', createdAt: { $gte: new Date(Date.now() - 7 * DAY) } };
    if (userId) match.createdBy = userId;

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

    const result = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date(Date.now() - i * DAY).toLocaleDateString('en-CA', { timeZone: TIMEZONE });
        const row = rows.find((r) => r._id === date);
        result.push({ date, orders: row ? row.orders : 0, revenue: row ? row.revenue : 0 });
    }
    return result;
};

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
    if (req.user.role === 'admin') {
        const [lowStock, last7Days, allTime] = await Promise.all([
            getLowStock(),
            getLast7Days(),
            getAllTime(),
        ]);
        return res.json({ lowStock, last7Days, allTime });
    }

    const [last7Days, allTime] = await Promise.all([
        getLast7Days(req.user._id),
        getAllTime(req.user._id),
    ]);
    res.json({ last7Days, allTime });
};
