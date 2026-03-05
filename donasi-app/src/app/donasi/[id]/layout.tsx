
import { Metadata } from 'next';

type Props = {
    params: Promise<{ id: string }>;
    children: React.ReactNode;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;

    try {
        const res = await fetch(`http://localhost:3001/campaigns/${id}`);
        if (!res.ok) throw new Error('Failed to fetch campaign');

        const response = await res.json();
        const data = response.data;

        const current = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(data.currentAmount));
        const target = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(data.targetAmount));

        const imageUrl = data.imageUrl
            ? (data.imageUrl.startsWith('http') ? data.imageUrl : `http://localhost:3001${data.imageUrl}`)
            : "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=2070&auto=format&fit=crop";

        const description = `Mari bantu ${data.title}. Terkumpul ${current} dari target ${target}. Bantu bagikan atau donasi sekarang!`;

        return {
            title: data.title,
            description: description,
            openGraph: {
                title: data.title,
                description: description,
                images: [
                    {
                        url: imageUrl,
                        width: 1200,
                        height: 630,
                        alt: data.title,
                    },
                ],
                type: 'website',
            },
            twitter: {
                card: 'summary_large_image',
                title: data.title,
                description: description,
                images: [imageUrl],
            },
        };
    } catch (error) {
        return {
            title: 'Donasi - MataDonasi',
            description: 'Platform donasi terpercaya.',
        };
    }
}

export default function DonationLayout({ children }: Props) {
    return <>{children}</>;
}
