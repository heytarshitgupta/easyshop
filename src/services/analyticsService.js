const prisma = require('../config/prismaClient');

/**
 * logSale — Writes a sale event to PostgreSQL SalesLog table
 * Called after a successful sale in the existing sellProduct flow (if integrated later)
 * 
 * @param {Object} saleData
 * @param {string} saleData.shopId       - MongoDB User _id (as string)
 * @param {string} saleData.shopName     - Username of the shop owner
 * @param {string} saleData.productName  - Name of the product sold
 * @param {number} saleData.quantity     - Units sold
 * @param {number} saleData.amount       - Total sale amount (price × quantity)
 * @param {string} saleData.orderId      - Unique order identifier (UUID or custom)
 * @returns {Promise<Object>}            - The created SalesLog record
 */
const logSale = async ({ shopId, shopName, productName, quantity, amount, orderId }) => {
    const sale = await prisma.salesLog.create({
        data: {
            shopId,
            shopName,
            productName,
            quantity,
            amount,
            orderId
        }
    });
    return sale;
};

/**
 * getSalesAnalytics — Aggregates sales data for a specific shop from PostgreSQL
 * 
 * @param {string} shopId - The MongoDB User _id (as string) used to identify the shop
 * @returns {Promise<Object>} - { totalRevenue, totalOrders, bestSellingProduct }
 */
const getSalesAnalytics = async (shopId) => {
    // 1. Total Revenue — sum of all `amount` values for this shop
    const revenueResult = await prisma.salesLog.aggregate({
        where: { shopId },
        _sum: { amount: true },
        _count: { id: true }
    });

    const totalRevenue = revenueResult._sum.amount || 0;
    const totalOrders  = revenueResult._count.id   || 0;

    // 2. Best Selling Product — the product with the highest total quantity sold
    const productGroups = await prisma.salesLog.groupBy({
        by: ['productName'],
        where: { shopId },
        _sum: { quantity: true },
        orderBy: {
            _sum: { quantity: 'desc' }
        },
        take: 1  // Only the top result
    });

    const bestSellingProduct = productGroups.length > 0
        ? {
            name: productGroups[0].productName,
            totalQuantitySold: productGroups[0]._sum.quantity
          }
        : null;

    return {
        totalRevenue,
        totalOrders,
        bestSellingProduct
    };
};

module.exports = { logSale, getSalesAnalytics };
