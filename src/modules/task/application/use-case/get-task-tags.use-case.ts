import { Injectable, NotFoundException } from '@nestjs/common';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class GetTaskTagsUseCase {
    constructor(
        private readonly taskRepository: ITaskRepository,
        private readonly tagRepository: ITagRepository
    ) {}

    async execute(id: string) {
        const task = await this.taskRepository.findById(Id.from(id));
        if (!task) {
            throw new NotFoundException('Task not found');
        }
        const tags = await Promise.all(
            task.getTagIds().map((tagId) => {
                return this.tagRepository.findById(tagId);
            })
        );
        return {
            task,
            tags: tags.filter((tag) => {
                return tag !== null;
            }),
        };
    }
}
