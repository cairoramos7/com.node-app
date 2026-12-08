import { Injectable, NotFoundException } from '@nestjs/common';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class GetTagByIdUseCase {
    constructor(private readonly tagRepository: ITagRepository) {}
    async execute(id: string) {
        const tag = await this.tagRepository.findById(Id.from(id));
        if (!tag) {
            throw new NotFoundException('Tag not found');
        }
        return tag;
    }
}
