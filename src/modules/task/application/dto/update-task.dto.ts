import { IsBoolean, IsNotEmpty, IsString, ValidateIf } from 'class-validator';

export class UpdateTaskDto {
    @ValidateIf((_, value) => {
        return value !== undefined;
    })
    @IsString()
    @IsNotEmpty()
    title?: string;

    @ValidateIf((_, value) => {
        return value !== undefined;
    })
    @IsBoolean()
    done?: boolean;

    @ValidateIf((_, value) => {
        return value !== undefined && value !== null;
    })
    @IsString()
    projectId?: string | null;
}
