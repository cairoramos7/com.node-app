import { Injectable, NotFoundException } from '@nestjs/common';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class RemoveTagFromTaskUseCase {
    constructor(
        private readonly taskRepository: ITaskRepository,
        private readonly tagRepository: ITagRepository
    ) {}
    async execute(taskId: string, tagId: string): Promise<void> {
        const task = await this.taskRepository.findById(Id.from(taskId));
        if (!task) {
            throw new NotFoundException('Task not found');
        }
        const tag = await this.tagRepository.findById(Id.from(tagId));
        if (!tag) {
            throw new NotFoundException('Tag not found');
        }
        task.removeTagId(tag.id);
        await this.taskRepository.update(task);
    }
}
