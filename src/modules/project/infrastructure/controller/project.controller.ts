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
import { CreateProjectUseCase } from '@/modules/project/application/use-case/create-project.use-case';
import { DeleteProjectUseCase } from '@/modules/project/application/use-case/delete-project.use-case';
import { GetAllProjectsUseCase } from '@/modules/project/application/use-case/get-all-projects.use-case';
import { GetProjectByIdUseCase } from '@/modules/project/application/use-case/get-project-by-id.use-case';
import { UpdateProjectUseCase } from '@/modules/project/application/use-case/update-project.use-case';
import { CreateProjectDto } from '@/modules/project/application/dto/create-project.dto';
import { UpdateProjectDto } from '@/modules/project/application/dto/update-project.dto';

@Controller('project')
export class ProjectController {
    constructor(
        private readonly createProjectUseCase: CreateProjectUseCase,
        private readonly getAllProjectsUseCase: GetAllProjectsUseCase,
        private readonly getProjectByIdUseCase: GetProjectByIdUseCase,
        private readonly updateProjectUseCase: UpdateProjectUseCase,
        private readonly deleteProjectUseCase: DeleteProjectUseCase
    ) {}

    @Post()
    async create(@Body() dto: CreateProjectDto) {
        const project = await this.createProjectUseCase.execute(dto);
        return project.toJson();
    }

    @Get()
    async findAll() {
        const projects = await this.getAllProjectsUseCase.execute();
        return projects.map((project) => project.toJson());
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        const project = await this.getProjectByIdUseCase.execute(id);
        return project.toJson();
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
        const project = await this.updateProjectUseCase.execute(id, dto);
        return project.toJson();
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(@Param('id') id: string): Promise<void> {
        await this.deleteProjectUseCase.execute(id);
    }
}
