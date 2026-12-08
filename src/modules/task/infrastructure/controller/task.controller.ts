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
import { AddTagToTaskUseCase } from '@/modules/task/application/use-case/add-tag-to-task.use-case';
import { GetTaskTagsUseCase } from '@/modules/task/application/use-case/get-task-tags.use-case';
import { CreateTaskUseCase } from '@/modules/task/application/use-case/create-task.use-case';
import { DeleteTaskUseCase } from '@/modules/task/application/use-case/delete-task.use-case';
import { GetAllTasksUseCase } from '@/modules/task/application/use-case/get-all-tasks.use-case';
import { GetTaskByIdUseCase } from '@/modules/task/application/use-case/get-task-by-id.use-case';
import { UpdateTaskUseCase } from '@/modules/task/application/use-case/update-task.use-case';
import { CreateTaskDto } from '@/modules/task/application/dto/create-task.dto';
import { UpdateTaskDto } from '@/modules/task/application/dto/update-task.dto';
import { RemoveTagFromTaskUseCase } from '@/modules/task/application/use-case/remove-tag-from-task.use-case';

@Controller('task')
export class TaskController {
    constructor(
        private readonly removeTagFromTaskUseCase: RemoveTagFromTaskUseCase,
        private readonly addTagToTaskUseCase: AddTagToTaskUseCase,
        private readonly getTaskTagsUseCase: GetTaskTagsUseCase,
        private readonly createTaskUseCase: CreateTaskUseCase,
        private readonly deleteTaskUseCase: DeleteTaskUseCase,
        private readonly getAllTasksUseCase: GetAllTasksUseCase,
        private readonly getTaskByIdUseCase: GetTaskByIdUseCase,
        private readonly updateTaskUseCase: UpdateTaskUseCase
    ) {}

    @Post()
    async create(@Body() body: CreateTaskDto) {
        const result = await this.createTaskUseCase.execute(body);
        return result.toJson();
    }

    @Get()
    async findAll() {
        const result = await this.getAllTasksUseCase.execute();

        return result.map((t) => t.toJson());
    }

    @Post(':id/tags/:tagId')
    async addTag(@Param('id') id: string, @Param('tagId') tagId: string) {
        return (await this.addTagToTaskUseCase.execute(id, tagId)).toJson();
    }

    @Delete(':id/tags/:tagId')
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeTag(@Param('id') id: string, @Param('tagId') tagId: string): Promise<void> {
        await this.removeTagFromTaskUseCase.execute(id, tagId);
    }

    @Get(':id/tags')
    async getTags(@Param('id') id: string) {
        const { task, tags } = await this.getTaskTagsUseCase.execute(id);
        return {
            ...task.toJson(),
            tags: tags.map((tag) => {
                return tag.toJson();
            }),
        };
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        const result = await this.getTaskByIdUseCase.execute(id);

        return result.toJson();
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() body: UpdateTaskDto) {
        const result = await this.updateTaskUseCase.execute(id, body);
        return result.toJson();
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(@Param('id') id: string) {
        await this.deleteTaskUseCase.execute(id);
    }
}
