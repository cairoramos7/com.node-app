import { Module } from '@nestjs/common';
import { DeleteTagUseCase } from '@/modules/tag/application/use-case/delete-tag.use-case';
import { CreateTagUseCase } from '@/modules/tag/application/use-case/create-tag.use-case';
import { GetAllTagsUseCase } from '@/modules/tag/application/use-case/get-all-tags.use-case';
import { UpdateTagUseCase } from '@/modules/tag/application/use-case/update-tag.use-case';
import { GetTagByIdUseCase } from '@/modules/tag/application/use-case/get-tag-by-id.use-case';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { TagController } from '@/modules/tag/infrastructure/controller/tag.controller';
import { PrismaTagRepository } from '@/modules/tag/infrastructure/repository/prisma-tag.repository';

@Module({
    controllers: [TagController],
    providers: [
        CreateTagUseCase,
        DeleteTagUseCase,
        GetAllTagsUseCase,
        UpdateTagUseCase,
        GetTagByIdUseCase,
        { provide: ITagRepository, useClass: PrismaTagRepository },
    ],
    exports: [ITagRepository],
})
export class TagModule {}
