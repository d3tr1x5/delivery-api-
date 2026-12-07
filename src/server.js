require('dotenv').config();

const express = require('express');
const prisma = require('./config/database');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        message: 'Delivery REST API работает!'
    });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/orders', require('./routes/order.routes'));

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await prisma.$connect();

        app.listen(PORT, () => {
            console.log(`Сервер запущен: http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Ошибка запуска:', error);
        process.exit(1);
    }
}

startServer();