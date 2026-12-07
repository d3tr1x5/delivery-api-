require('dotenv').config();

const prisma = require('./config/database');
const bcrypt = require('bcryptjs');

async function main() {
    const adminPassword = await bcrypt.hash('Admin123!', 10);
    const courierPassword = await bcrypt.hash('Courier123!', 10);

    await prisma.user.upsert({
        where: { email: 'admin@delivery.local' },
        update: {
            password: adminPassword,
            role: 'ADMIN'
        },
        create: {
            name: 'Administrator',
            email: 'admin@delivery.local',
            password: adminPassword,
            role: 'ADMIN'
        }
    });

    await prisma.user.upsert({
        where: { email: 'courier@delivery.local' },
        update: {
            password: courierPassword,
            role: 'COURIER'
        },
        create: {
            name: 'Test Courier',
            email: 'courier@delivery.local',
            password: courierPassword,
            role: 'COURIER'
        }
    });

    console.log('Тестовые аккаунты созданы');
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });