import { Controller, Get, Post, Body, UseInterceptors, UploadedFile, UploadedFiles, Param, UseGuards, Req, BadRequestException } from '@nestjs/common';
import { FileInterceptor, FileFieldsInterceptor } from '@nestjs/platform-express';
import { CampaignService } from './campaign.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '@prisma/client';

@Controller('campaigns')
export class CampaignController {
    constructor(private readonly campaignService: CampaignService) { }

    @UseGuards(JwtAuthGuard)
    @Post()
    @UseInterceptors(FileInterceptor('file', {
        storage: diskStorage({
            destination: '/mnt/uploads/campaigns',
            filename: (req, file, callback) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = extname(file.originalname);
                callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
            },
        }),
    }))
    create(@Req() req: any, @Body() createCampaignDto: CreateCampaignDto, @UploadedFile() file: Express.Multer.File) {
        if (file) {
            createCampaignDto.imageUrl = `http://localhost:3001/uploads/campaigns/${file.filename}`;
        }

        // Manual casting and assign authorId from JWT
        const data = {
            ...createCampaignDto,
            targetAmount: Number(createCampaignDto.targetAmount),
            authorId: req.user.userId,
            isLiveRequest: String(createCampaignDto.isLiveRequest) === 'true',
        };

        return this.campaignService.create(data);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN) // Owner also passes due to RolesGuard logic
    @Post('admin/create')
    @UseInterceptors(FileFieldsInterceptor([
        { name: 'file', maxCount: 1 },
        { name: 'liveFile', maxCount: 1 },
    ], {
        storage: diskStorage({
            destination: '/mnt/uploads/campaigns',
            filename: (req, file, callback) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = extname(file.originalname);
                callback(null, `admin-${file.fieldname}-${uniqueSuffix}${ext}`);
            },
        }),
    }))
    createAdmin(@Req() req: any, @Body() createCampaignDto: CreateCampaignDto, @UploadedFiles() files: { file?: Express.Multer.File[], liveFile?: Express.Multer.File[] }) {
        if (files.file && files.file[0]) {
            createCampaignDto.imageUrl = `http://localhost:3001/uploads/campaigns/${files.file[0].filename}`;
        }

        // Handle liveFile if present
        if (files.liveFile && files.liveFile[0]) {
            createCampaignDto.liveMediaUrl = `http://localhost:3001/uploads/campaigns/${files.liveFile[0].filename}`;
        }

        // Logic: Admin creation = Auto activate Live Report if requested
        const data = {
            ...createCampaignDto,
            targetAmount: Number(createCampaignDto.targetAmount),
            authorId: req.user.userId,
            isLiveRequest: String(createCampaignDto.isLiveRequest) === 'true',
            liveMediaUrl: createCampaignDto.liveMediaUrl,
            status: 'ACTIVE' as any,
        };

        console.log("Controller mapped data:", JSON.stringify(data, null, 2));

        return this.campaignService.create(data);
    }

    @Get()
    findAll(@Req() req: any) {
        const type = req.query.type as string;
        return this.campaignService.findAll(type);
    }

    @Get('hero')
    async getHero() {
        const campaigns: any[] = await this.campaignService.getHeroCampaigns();

        return campaigns.map(camp => ({
            id: camp.id,
            title: camp.title,
            image: camp.imageUrl,
            latestReport: camp.updates.length > 0 ? {
                label: "LIVE UPDATE 🔴",
                headline: camp.updates[0].title,
                date: camp.updates[0].activityDate
            } : null
        }));
    }

    @Get('stats')
    async getStats() {
        return this.campaignService.getSummaryStats();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.campaignService.findOne(id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN) // Only Admin/Owner can update campaigns arbitrarily via this endpoint (or create a separate one for users)
    @Post(':id')
    update(@Param('id') id: string, @Body() data: any) {
        return this.campaignService.update(id, data);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Post(':id/updates')
    async addUpdate(@Param('id') id: string, @Body() data: { title: string, content: string, videoUrl?: string }) {
        try {
            return await this.campaignService.addUpdate(id, data);
        } catch (error: any) {
            throw new BadRequestException(error.message);
        }
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Post(':id/delete')
    remove(@Param('id') id: string) {
        return this.campaignService.remove(id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Get(':id/debug-reset-limit')
    async debugResetLimit(@Param('id') id: string) {
        return this.campaignService.debugResetDailyLimit(id);
    }
    @Get(':id/transparency')
    async getTransparency(@Param('id') id: string) {
        return this.campaignService.getTransparencyReport(id);
    }
}
