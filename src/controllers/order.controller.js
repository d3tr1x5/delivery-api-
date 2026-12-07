
const prisma = require('../config/database');

exports.createOrder = async (req, res) => {
    try {
        const { deliveryAddress, items } = req.body;

        if (
            typeof deliveryAddress !== 'string' ||
            !deliveryAddress.trim() ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({ message: 'Укажите адрес и товары' });
        }

        for (const item of items) {
            if (
                typeof item.productName !== 'string' ||
                !item.productName.trim() ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                typeof item.price !== 'number' ||
                !Number.isFinite(item.price) ||
                item.price < 0
            ) {
                return res.status(400).json({ message: 'Некорректные данные товара' });
            }
        }

        const totalPrice = items.reduce(
            (sum, item) => sum + item.quantity * item.price, 0
        );

        const order = await prisma.$transaction(async (tx) => {
            const newOrder = await tx.order.create({
                data: {
                    deliveryAddress: deliveryAddress.trim(),
                    totalPrice,
                    customerId: req.user.id,
                    items: { create: items }
                }
            });

            await tx.orderStatusHistory.create({
                data: {
                    orderId: newOrder.id,
                    status: 'CREATED',
                    comment: 'Заказ создан'
                }
            });

            return newOrder;
        });

        res.status(201).json({
            message: 'Заказ успешно создан',
            order
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка создания заказа' });
    }
};

exports.getOrders = async (req, res) => {
    try {
        const where = req.user.role === 'ADMIN'
            ? {}
            : req.user.role === 'COURIER'
                ? { courierId: req.user.id }
                : { customerId: req.user.id };

        const orders = await prisma.order.findMany({
            where,
            include: { items: true, history: true },
            orderBy: { createdAt: 'desc' }
        });

        res.json(orders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка получения заказов' });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: 'Некорректный ID' });
        }

        const order = await prisma.order.findUnique({
            where: { id },
            include: { items: true, history: true }
        });

        if (!order) {
            return res.status(404).json({ message: 'Заказ не найден' });
        }

        if (
            (req.user.role === 'CUSTOMER' && order.customerId !== req.user.id) ||
            (req.user.role === 'COURIER' && order.courierId !== req.user.id)
        ) {
            return res.status(403).json({ message: 'Доступ запрещён' });
        }

        res.json(order);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка получения заказа' });
    }
};

exports.updateStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { status, comment } = req.body;

        const allowedStatuses = [
            'CONFIRMED', 'PREPARING', 'PICKED_UP',
            'DELIVERING', 'DELIVERED', 'CANCELLED'
        ];

        if (!Number.isInteger(id) || id <= 0 || !allowedStatuses.includes(status)) {
            return res.status(400).json({ message: 'Некорректный ID или статус' });
        }

        const order = await prisma.order.findUnique({ where: { id } });

        if (!order) {
            return res.status(404).json({ message: 'Заказ не найден' });
        }

        if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
            return res.status(400).json({ message: 'Заказ уже завершён' });
        }

        const updatedOrder = await prisma.$transaction(async (tx) => {
            const updated = await tx.order.update({
                where: { id },
                data: { status }
            });

            await tx.orderStatusHistory.create({
                data: {
                    orderId: id,
                    status,
                    comment: comment || null
                }
            });

            return updated;
        });

        res.json({
            message: 'Статус заказа обновлён',
            order: updatedOrder
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка обновления статуса' });
    }
};

exports.cancelOrder = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: 'Некорректный ID' });
        }

        const order = await prisma.order.findUnique({ where: { id } });

        if (!order || order.customerId !== req.user.id) {
            return res.status(404).json({ message: 'Заказ не найден' });
        }

        if (!['CREATED', 'CONFIRMED'].includes(order.status)) {
            return res.status(400).json({ message: 'Заказ уже нельзя отменить' });
        }

        const cancelled = await prisma.$transaction(async (tx) => {
            const updated = await tx.order.update({
                where: { id },
                data: { status: 'CANCELLED' }
            });

            await tx.orderStatusHistory.create({
                data: {
                    orderId: id,
                    status: 'CANCELLED',
                    comment: 'Заказ отменён клиентом'
                }
            });

            return updated;
        });

        res.json({ message: 'Заказ отменён', order: cancelled });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка отмены заказа' });
    }
};

exports.updateOrder = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { deliveryAddress, items } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: 'Некорректный ID' });
        }

        if (
            typeof deliveryAddress !== 'string' ||
            !deliveryAddress.trim() ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({ message: 'Укажите адрес и товары' });
        }

        for (const item of items) {
            if (
                typeof item.productName !== 'string' ||
                !item.productName.trim() ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                typeof item.price !== 'number' ||
                !Number.isFinite(item.price) ||
                item.price < 0
            ) {
                return res.status(400).json({ message: 'Некорректные данные товара' });
            }
        }

        const order = await prisma.order.findUnique({ where: { id } });

        if (!order || order.customerId !== req.user.id) {
            return res.status(404).json({ message: 'Заказ не найден' });
        }

        if (order.status !== 'CREATED') {
            return res.status(400).json({
                message: 'Можно изменять только созданные заказы'
            });
        }

        const totalPrice = items.reduce(
            (sum, item) => sum + item.quantity * item.price, 0
        );

        const updatedOrder = await prisma.$transaction(async (tx) => {
            await tx.orderItem.deleteMany({ where: { orderId: id } });

            return tx.order.update({
                where: { id },
                data: {
                    deliveryAddress: deliveryAddress.trim(),
                    totalPrice,
                    items: { create: items }
                },
                include: { items: true, history: true }
            });
        });

        res.json({
            message: 'Заказ успешно обновлён',
            order: updatedOrder
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка обновления заказа' });
    }
};

exports.deleteOrder = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Некорректный ID'
            });
        }

        const order = await prisma.order.findUnique({
            where: { id }
        });

        if (!order || order.customerId !== req.user.id) {
            return res.status(404).json({
                message: 'Заказ не найден'
            });
        }

        if (order.status !== 'CREATED') {
            return res.status(400).json({
                message: 'Можно удалить только созданный заказ'
            });
        }

        await prisma.$transaction(async (tx) => {
            await tx.orderItem.deleteMany({
                where: { orderId: id }
            });

            await tx.orderStatusHistory.deleteMany({
                where: { orderId: id }
            });

            await tx.order.delete({
                where: { id }
            });
        });

        res.json({
            message: 'Заказ успешно удалён'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Ошибка удаления заказа'
        });
    }
};

exports.assignCourier = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const courierId = Number(req.body.courierId);

        if (
            !Number.isInteger(id) || id <= 0 ||
            !Number.isInteger(courierId) || courierId <= 0
        ) {
            return res.status(400).json({
                message: 'Некорректный ID заказа или курьера'
            });
        }

        const order = await prisma.order.findUnique({
            where: { id }
        });

        if (!order) {
            return res.status(404).json({
                message: 'Заказ не найден'
            });
        }

        const courier = await prisma.user.findUnique({
            where: { id: courierId }
        });

        if (!courier || courier.role !== 'COURIER') {
            return res.status(400).json({
                message: 'Указанный пользователь не является курьером'
            });
        }

        if (
            order.status === 'CANCELLED' ||
            order.status === 'DELIVERED'
        ) {
            return res.status(400).json({
                message: 'Нельзя назначить курьера на завершённый заказ'
            });
        }

        const updatedOrder = await prisma.order.update({
            where: { id },
            data: { courierId },
            include: {
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                courier: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                items: true
            }
        });

        return res.json({
            message: 'Курьер успешно назначен',
            order: updatedOrder
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Ошибка назначения курьера'
        });
    }
};

