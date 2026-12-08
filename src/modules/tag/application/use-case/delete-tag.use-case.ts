import { Injectable, NotFoundException } from '@nestjs/common';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class DeleteTagUseCase {
    constructor(private readonly tagRepository: ITagRepository) {}

    async execute(id: string): Promise<void> {
        const tagId = Id.from(id);
        const tag = await this.tagRepository.findById(tagId);
        if (!tag) {
            throw new NotFoundException('Tag not found');
        }

        const inUse = await this.tagRepository.isInUse(tagId);
        tag.ensureCanBeDeleted(inUse);
        await this.tagRepository.delete(tagId);
    }
}
