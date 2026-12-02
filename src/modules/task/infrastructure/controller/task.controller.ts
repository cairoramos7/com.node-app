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
    Put,
} from '@nestjs/common';
import { CreateTaskUseCase } from '@/modules/task/application/use-case/create-task.use-case';
import { DeleteTaskUseCase } from '@/modules/task/application/use-case/delete-task.use-case';
import { GetAllTasksUseCase } from '@/modules/task/application/use-case/get-all-tasks.use-case';
import { GetTaskByIdUseCase } from '@/modules/task/application/use-case/get-task-by-id.use-case';
import { UpdateTaskUseCase } from '@/modules/task/application/use-case/update-task.use-case';
import { CreateTaskDto } from '@/modules/task/application/dto/create-task.dto';
import { UpdateTaskDto } from '@/modules/task/application/dto/update-task.dto';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants';

@Controller('task')
export class TaskController {
    constructor(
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
