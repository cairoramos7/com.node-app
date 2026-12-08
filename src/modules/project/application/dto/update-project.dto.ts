import { IsIn, IsNotEmpty, IsString, ValidateIf } from 'class-validator';

export class UpdateProjectDto {
    @ValidateIf((_, value) => {
        return value !== undefined;
    })
    @IsIn([], { message: 'maxTasks cannot be changed after creation' })
    maxTasks?: never;

    @ValidateIf((_, value) => {
        return value !== undefined;
    })
    @IsString()
    @IsNotEmpty()
    name?: string;

    @ValidateIf((_, value) => {
        return value !== undefined;
    })
    @IsString()
    @IsNotEmpty()
    description?: string;
}
