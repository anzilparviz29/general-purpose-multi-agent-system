import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateKnowledgeBaseDto } from './dto/create-knowledge-base.dto';
import { UpdateKnowledgeBaseDto } from './dto/update-knowledge-base.dto';
import { KnowledgeDocType, KnowledgeStatus, Prisma } from '@prisma/client';

@Injectable()
export class KnowledgeBaseService {
  private readonly logger = new Logger(KnowledgeBaseService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new knowledge base document
   */
  async create(createDto: CreateKnowledgeBaseDto) {
    try {
      const document = await this.prisma.knowledgeBase.create({
        data: createDto,
      });

      this.logger.log(`Created knowledge base document: ${document.id}`);
      return {
        success: true,
        data: document,
      };
    } catch (error) {
      this.logger.error(`Failed to create knowledge base document: ${error.message}`);
      throw new BadRequestException('Failed to create knowledge base document');
    }
  }

  /**
   * Find all documents with optional filters
   */
  async findAll(filters?: {
    documentType?: KnowledgeDocType;
    category?: string;
    status?: KnowledgeStatus;
    search?: string;
  }) {
    try {
      const where: Prisma.KnowledgeBaseWhereInput = {};

      if (filters?.documentType) {
        where.documentType = filters.documentType;
      }

      if (filters?.category) {
        where.category = filters.category;
      }

      if (filters?.status) {
        where.status = filters.status;
      }

      if (filters?.search) {
        where.OR = [
          { title: { contains: filters.search, mode: 'insensitive' } },
          { content: { contains: filters.search, mode: 'insensitive' } },
          { tags: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      const documents = await this.prisma.knowledgeBase.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
      });

      return {
        success: true,
        data: documents,
        count: documents.length,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch knowledge base documents: ${error.message}`);
      throw new BadRequestException('Failed to fetch documents');
    }
  }

  /**
   * Find document by ID
   */
  async findOne(id: string) {
    try {
      const document = await this.prisma.knowledgeBase.findUnique({
        where: { id },
      });

      if (!document) {
        throw new NotFoundException(`Document with ID ${id} not found`);
      }

      return {
        success: true,
        data: document,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Failed to fetch document: ${error.message}`);
      throw new BadRequestException('Failed to fetch document');
    }
  }

  /**
   * Update document
   */
  async update(id: string, updateDto: UpdateKnowledgeBaseDto) {
    try {
      const document = await this.prisma.knowledgeBase.update({
        where: { id },
        data: updateDto,
      });

      this.logger.log(`Updated knowledge base document: ${id}`);
      return {
        success: true,
        data: document,
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException(`Document with ID ${id} not found`);
      }
      this.logger.error(`Failed to update document: ${error.message}`);
      throw new BadRequestException('Failed to update document');
    }
  }

  /**
   * Delete document
   */
  async remove(id: string) {
    try {
      await this.prisma.knowledgeBase.delete({
        where: { id },
      });

      this.logger.log(`Deleted knowledge base document: ${id}`);
      return {
        success: true,
        message: 'Document deleted successfully',
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException(`Document with ID ${id} not found`);
      }
      this.logger.error(`Failed to delete document: ${error.message}`);
      throw new BadRequestException('Failed to delete document');
    }
  }

  /**
   * Search documents by content
   */
  async search(query: string) {
    try {
      const documents = await this.prisma.knowledgeBase.findMany({
        where: {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { content: { contains: query, mode: 'insensitive' } },
            { tags: { contains: query, mode: 'insensitive' } },
            { category: { contains: query, mode: 'insensitive' } },
          ],
          status: KnowledgeStatus.APPROVED, // Only search approved documents
        },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      });

      return {
        success: true,
        data: documents,
        count: documents.length,
      };
    } catch (error) {
      this.logger.error(`Search failed: ${error.message}`);
      throw new BadRequestException('Search failed');
    }
  }

  /**
   * Get document categories
   */
  async getCategories() {
    try {
      const categories = await this.prisma.knowledgeBase.findMany({
        where: { category: { not: null } },
        select: { category: true },
        distinct: ['category'],
      });

      return {
        success: true,
        data: categories.map((c) => c.category).filter(Boolean),
      };
    } catch (error) {
      this.logger.error(`Failed to fetch categories: ${error.message}`);
      throw new BadRequestException('Failed to fetch categories');
    }
  }

  /**
   * Mark document as indexed
   */
  async markAsIndexed(id: string) {
    try {
      const document = await this.prisma.knowledgeBase.update({
        where: { id },
        data: {
          isIndexed: true,
          lastIndexedAt: new Date(),
        },
      });

      return {
        success: true,
        data: document,
      };
    } catch (error) {
      this.logger.error(`Failed to mark document as indexed: ${error.message}`);
      throw new BadRequestException('Failed to update index status');
    }
  }
}
