import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Patch,
    Post,
} from '@nestjs/common';
import { DeleteTagUseCase } from '@/modules/tag/application/use-case/delete-tag.use-case';
import { CreateTagDto } from '@/modules/tag/application/dto/create-tag.dto';
import { UpdateTagDto } from '@/modules/tag/application/dto/update-tag.dto';
import { UpdateTagUseCase } from '@/modules/tag/application/use-case/update-tag.use-case';
import { GetTagByIdUseCase } from '@/modules/tag/application/use-case/get-tag-by-id.use-case';
import { CreateTagUseCase } from '@/modules/tag/application/use-case/create-tag.use-case';
import { GetAllTagsUseCase } from '@/modules/tag/application/use-case/get-all-tags.use-case';

@Controller('tag')
export class TagController {
    constructor(
        private readonly deleteTag: DeleteTagUseCase,
        private readonly createTag: CreateTagUseCase,
        private readonly getAllTags: GetAllTagsUseCase,
        private readonly updateTag: UpdateTagUseCase,
        private readonly getTagById: GetTagByIdUseCase
    ) {}

    @Post()
    async create(@Body() dto: CreateTagDto) {
        return (await this.createTag.execute(dto)).toJson();
    }

    @Get()
    async findAll() {
        const tags = await this.getAllTags.execute();
        return tags.map((tag) => {
            return tag.toJson();
        });
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return (await this.getTagById.execute(id)).toJson();
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(@Param('id') id: string): Promise<void> {
        await this.deleteTag.execute(id);
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() dto: UpdateTagDto) {
        return (await this.updateTag.execute(id, dto)).toJson();
    }
}
