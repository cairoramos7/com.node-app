import { Injectable } from '@nestjs/common';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';

@Injectable()
export class GetAllTagsUseCase {
    constructor(private readonly tagRepository: ITagRepository) {}

    async execute() {
        return this.tagRepository.findAll();
    }
}
