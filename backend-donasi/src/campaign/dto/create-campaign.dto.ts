import { IsString, IsDecimal, IsOptional, IsEnum, IsNotEmpty } from 'class-validator';
import { CampaignType } from '@prisma/client';

export class CreateCampaignDto {
    @IsString()
    @IsNotEmpty()
    title: string;

    @IsString()
    @IsNotEmpty()
    description: string;

    @IsNotEmpty()
    targetAmount: number | string; // Handle string from FormData

    @IsOptional()
    deadline?: string;

    @IsOptional()
    imageUrl?: string;

    @IsEnum(CampaignType)
    category: CampaignType;

    @IsString()
    @IsOptional()
    categoryDetail?: string;

    @IsString()
    @IsNotEmpty()
    authorId: string;

    @IsOptional()
    isLive?: boolean;

    @IsOptional()
    liveEndDate?: string | Date;

    @IsOptional()
    @IsString()
    liveMediaUrl?: string;
}
