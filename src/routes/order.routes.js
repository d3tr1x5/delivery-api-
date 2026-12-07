
const express = require('express');
const router = express.Router();

const orderController = require('../controllers/order.controller');
const { auth, allowRoles } = require('../middleware/auth');

// Авторизация обязательна для всех маршрутов заказов
router.use(auth);

// Создание заказа — только CUSTOMER
router.post(
    '/',
    allowRoles('CUSTOMER'),
    orderController.createOrder
);

// Получение списка заказов
router.get(
    '/',
    orderController.getOrders
);

// Получение заказа по ID
router.get(
    '/:id',
    orderController.getOrderById
);

// Обновление заказа — только CUSTOMER
router.patch(
    '/:id',
    allowRoles('CUSTOMER'),
    orderController.updateOrder
);

// Изменение статуса — ADMIN или COURIER
router.patch(
    '/:id/status',
    allowRoles('ADMIN', 'COURIER'),
    orderController.updateStatus
);

// Назначение курьера — только ADMIN
router.patch(
    '/:id/assign',
    allowRoles('ADMIN'),
    orderController.assignCourier
);

// Удаление заказа — только CUSTOMER
router.delete(
    '/:id',
    allowRoles('CUSTOMER'),
    orderController.deleteOrder
);

module.exports = router;
