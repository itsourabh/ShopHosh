const Order = require('../model/orderModel');
const Payment = require('../model/paymentModel');
const Product = require('../model/productModel');

const getAnalyticsSummary = async (req, res) => {
    try {
        const [orderCount, statusCounts, paidPayments, activeProductCount, monthlyRevenue, topProducts] = await Promise.all([
            Order.countDocuments(),
            Order.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } },
                { $project: { _id: 0, status: '$_id', count: 1 } },
                { $sort: { status: 1 } }
            ]),
            Payment.aggregate([
                { $match: { status: 'paid' } },
                { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
            ]),
            Product.countDocuments(),
            Payment.aggregate([
                { $match: { status: 'paid' } },
                {
                    $group: {
                        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                        revenue: { $sum: '$amount' },
                        payments: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } },
                { $project: { _id: 0, year: '$_id.year', month: '$_id.month', revenue: 1, payments: 1 } }
            ]),
            Order.aggregate([
                { $match: { status: { $ne: 'cancelled' } } },
                { $unwind: '$items' },
                {
                    $group: {
                        _id: '$items.product',
                        name: { $first: '$items.name' },
                        unitsSold: { $sum: '$items.quantity' },
                        revenue: { $sum: { $multiply: ['$items.unitPrice', '$items.quantity'] } }
                    }
                },
                { $sort: { unitsSold: -1 } },
                { $limit: 5 },
                { $project: { _id: 0, productId: '$_id', name: 1, unitsSold: 1, revenue: 1 } }
            ])
        ]);

        const paidTotal = paidPayments[0]?.total || 0;
        const paidCount = paidPayments[0]?.count || 0;

        res.json({
            success: true,
            data: {
                totals: {
                    orders: orderCount,
                    activeProducts: activeProductCount,
                    paidPayments: paidCount,
                    paidRevenue: paidTotal,
                    averagePaidOrderValue: paidCount ? paidTotal / paidCount : 0
                },
                ordersByStatus: statusCounts,
                monthlyPaidRevenue: monthlyRevenue,
                topProductsByUnitsSold: topProducts
            }
        });
    } catch (error) {
        console.error('Failed to load analytics:', error);
        res.status(500).json({ success: false, message: 'Failed to load analytics' });
    }
};

module.exports = { getAnalyticsSummary };

