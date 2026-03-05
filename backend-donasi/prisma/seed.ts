import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const email = 'admin@donasi.com';
    const password = 'password123'; // Default password
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.upsert({
        where: { email },
        update: {
            role: Role.OWNER, // Ensure role is OWNER
            password: hashedPassword, // Reset password just in case
        },
        create: {
            email,
            name: 'Super Admin',
            password: hashedPassword,
            role: Role.OWNER,
        },
    });

    console.log(`User seeded: ${user.email} with role ${user.role}`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
