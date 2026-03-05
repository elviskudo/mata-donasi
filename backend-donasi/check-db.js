const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const campaigns = await prisma.campaign.findMany({
            select: { id: true, title: true, imageUrl: true }
        });
        console.log(JSON.stringify(campaigns, null, 2));
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
