import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Memulai seeding data Hero...');

    // 1. Cari user (admin atau donatur) untuk jadi author
    let user = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    if (!user) user = await prisma.user.findFirst();

    if (!user) {
        console.error('❌ Error: User tidak ditemukan. Jalankan aplikasi dulu agar AppService membuat user default.');
        return;
    }

    // 2. Bersihkan data lama agar tidak duplikat (opsional)
    await prisma.campaign.deleteMany({ where: { isFeatured: true } });

    // 3. Buat Kampanye Unggulan dengan Updates
    const campaign = await prisma.campaign.create({
        data: {
            title: 'Darurat Gempa Bumi: Bantu Bangun Kembali',
            description: 'Mari bantu saudara kita yang terkena dampak gempa di wilayah terpencil.',
            category: 'DONASI_UMUM',
            targetAmount: 500000000,
            status: 'ACTIVE',
            isFeatured: true,
            imageUrl: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?q=80&w=1000', // Gambar dummy premium
            categoryDetail: 'Mendesak',
            authorId: user.id,
            updates: {
                create: [
                    {
                        title: 'Tim Medis Tiba di Lokasi',
                        content: 'Tim relawan medis telah mendirikan tenda darurat.',
                        activityDate: new Date(Date.now() - 86400000) // Kemarin
                    },
                    {
                        title: 'Penyaluran Logistik Tahap 1',
                        content: 'Bahan makanan dan selimut telah dibagikan ke 100 KK.',
                        activityDate: new Date() // Hari ini (Terbaru)
                    }
                ]
            }
        }
    });

    console.log('✅ Berhasil membuat Featured Campaign:', campaign.title);
}

main()
    .catch((e) => {
        console.error('❌ Gagal seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
