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
import { CreateTaskUseCase } from '../../application/use-case/create-task.use-case.js';
import { DeleteTaskUseCase } from '../../application/use-case/delete-task.use-case.js';
import { GetAllTasksUseCase } from '../../application/use-case/get-all-tasks.use-case.js';
import { GetTaskByIdUseCase } from '../../application/use-case/get-task-by-id.use-case.js';
import { UpdateTaskUseCase } from '../../application/use-case/update-task.use-case.js';
import { CreateTaskDto } from '../../application/dto/create-task.dto.js';
import { UpdateTaskDto } from '../../application/dto/update-task.dto.js';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants.js';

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
