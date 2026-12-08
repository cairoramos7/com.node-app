import { Injectable } from '@nestjs/common';
import { CreateTagDto } from '@/modules/tag/application/dto/create-tag.dto';
import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class CreateTagUseCase {
    constructor(private readonly tagRepository: ITagRepository) {}

    async execute(dto: CreateTagDto): Promise<Tag> {
        return this.tagRepository.create(Tag.create(Id.generate(), dto));
    }
}
