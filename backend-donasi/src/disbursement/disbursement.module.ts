import { Module } from '@nestjs/common';
import { DisbursementService } from './disbursement.service';
import { DisbursementController } from './disbursement.controller';
import { PrismaService } from '../prisma/prisma.service';
import { DonationModule } from '../donation/donation.module';

@Module({
    imports: [DonationModule],
    controllers: [DisbursementController],
    providers: [DisbursementService, PrismaService],
    exports: [DisbursementService]
})
export class DisbursementModule { }
