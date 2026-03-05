import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({
    cors: {
        origin: '*',
    },
})
export class DonationGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    handleConnection(client: any) {
        console.log('Client connected:', client.id);
    }

    handleDisconnect(client: any) {
        console.log('Client disconnected:', client.id);
    }

    notifyAmenUpdate(donationId: string, amenCount: number) {
        this.server.emit('amenUpdate', { donationId, amenCount });
    }

    notifyWhaleDonation(data: { donorName: string, amount: number, campaignTitle: string }) {
        // Broadcast for high-value donation effects (Azera Intervention)
        this.server.emit('whaleDonation', data);
    }

    notifyDisbursementUpdate(campaignId: string) {
        this.server.emit('disbursementUpdate', { campaignId });
    }
}
