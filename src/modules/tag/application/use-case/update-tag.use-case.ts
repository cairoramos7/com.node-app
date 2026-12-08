import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateTagDto } from '@/modules/tag/application/dto/update-tag.dto';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class UpdateTagUseCase {
    constructor(private readonly tagRepository: ITagRepository) {}
    async execute(id: string, dto: UpdateTagDto) {
        const tag = await this.tagRepository.findById(Id.from(id));
        if (!tag) {
            throw new NotFoundException('Tag not found');
        }
        tag.update(dto);
        return this.tagRepository.update(tag);
    }
}
