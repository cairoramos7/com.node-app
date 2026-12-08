import { IsNotEmpty, IsString, ValidateIf } from 'class-validator';

export class UpdateTagDto {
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
    color?: string;
}
