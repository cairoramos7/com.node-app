import { IsNotEmpty, IsString } from 'class-validator';

export class RenameTagDto {
    @IsString()
    @IsNotEmpty()
    name: string;
}
