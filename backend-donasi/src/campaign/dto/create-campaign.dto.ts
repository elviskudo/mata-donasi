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
    @IsOptional()
    authorId?: string;

    @IsOptional()
    isLive?: boolean;

    @IsOptional()
    isLiveRequest?: boolean;

    @IsOptional()
    liveEndsAt?: string | Date;

    @IsOptional()
    @IsString()
    liveMediaUrl?: string;

    @IsOptional()
    @IsString()
    location?: string;

    @IsOptional()
    tags?: string | string[]; // Can be string if sent via FormData or array
}
