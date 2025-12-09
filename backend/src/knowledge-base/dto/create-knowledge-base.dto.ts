import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsInt,
  Min,
} from 'class-validator';
import { KnowledgeDocType, KnowledgeStatus } from '@prisma/client';

export class CreateKnowledgeBaseDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsEnum(KnowledgeDocType)
  @IsOptional()
  documentType?: KnowledgeDocType;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  tags?: string;

  @IsString()
  @IsOptional()
  author?: string;

  @IsString()
  @IsOptional()
  version?: string;

  @IsEnum(KnowledgeStatus)
  @IsOptional()
  status?: KnowledgeStatus;

  @IsString()
  @IsOptional()
  filePath?: string;

  @IsString()
  @IsOptional()
  fileUrl?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  fileSize?: number;

  @IsString()
  @IsOptional()
  mimeType?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsString()
  @IsOptional()
  allowedRoles?: string;
}
