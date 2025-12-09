import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { KnowledgeBaseService } from './knowledge-base.service';
import { CreateKnowledgeBaseDto } from './dto/create-knowledge-base.dto';
import { UpdateKnowledgeBaseDto } from './dto/update-knowledge-base.dto';
import { KnowledgeDocType, KnowledgeStatus } from '@prisma/client';

@Controller('knowledge-base')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class KnowledgeBaseController {
  constructor(private readonly knowledgeBaseService: KnowledgeBaseService) {}

  @Post()
  create(@Body() createDto: CreateKnowledgeBaseDto) {
    return this.knowledgeBaseService.create(createDto);
  }

  @Get()
  findAll(
    @Query('documentType') documentType?: KnowledgeDocType,
    @Query('category') category?: string,
    @Query('status') status?: KnowledgeStatus,
    @Query('search') search?: string,
  ) {
    return this.knowledgeBaseService.findAll({
      documentType,
      category,
      status,
      search,
    });
  }

  @Get('search')
  search(@Query('q') query: string) {
    return this.knowledgeBaseService.search(query);
  }

  @Get('categories')
  getCategories() {
    return this.knowledgeBaseService.getCategories();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.knowledgeBaseService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateKnowledgeBaseDto) {
    return this.knowledgeBaseService.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.knowledgeBaseService.remove(id);
  }

  @Post(':id/index')
  markAsIndexed(@Param('id') id: string) {
    return this.knowledgeBaseService.markAsIndexed(id);
  }
}
