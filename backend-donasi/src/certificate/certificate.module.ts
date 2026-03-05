import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CertificateService } from './certificate_award.service';

@Module({
    imports: [PrismaModule],
    providers: [CertificateService],
    exports: [CertificateService],
})
export class CertificateModule { }
