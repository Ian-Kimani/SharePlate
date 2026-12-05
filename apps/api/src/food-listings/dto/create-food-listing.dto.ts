import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AllergenInfoStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDate,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateFoodListingDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @MaxLength(120)
  title!: string;

  @ApiProperty({ maxLength: 2000 })
  @IsString()
  @MaxLength(2000)
  description!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ minimum: 1, example: 20 })
  @IsInt()
  @Min(1)
  quantityAvailable!: number;

  @ApiProperty({ example: 'portions' })
  @IsString()
  @MaxLength(40)
  quantityUnit!: string;

  @ApiProperty({ format: 'date-time' })
  @Type(() => Date)
  @IsDate()
  collectionDeadline!: Date;

  @ApiProperty({ maxLength: 160 })
  @IsString()
  @MaxLength(160)
  pickupArea!: string;

  @ApiProperty({ maxLength: 1000, writeOnly: true })
  @IsString()
  @MaxLength(1000)
  privatePickupInstructions!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  organizationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  imageUrl?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  preparedAt?: Date;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  bestBeforeAt?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  storageInstructions?: string;

  @ApiPropertyOptional({ enum: AllergenInfoStatus })
  @IsOptional()
  @IsEnum(AllergenInfoStatus)
  allergenInfoStatus?: AllergenInfoStatus;

  @ApiPropertyOptional({ type: [String], maxItems: 30 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  allergens?: string[];

  @ApiPropertyOptional({ minimum: -90, maximum: 90 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  pickupLatitude?: number;

  @ApiPropertyOptional({ minimum: -180, maximum: 180 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  pickupLongitude?: number;
}
