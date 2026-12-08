import { Inject, Injectable } from '@nestjs/common';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaService } from '@/shared/infrastructure/database/prisma.service';
import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { TagInUseException } from '@/modules/tag/domain/exception/tag-in-use.exception';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { TagMapper } from '@/modules/tag/infrastructure/mapper/tag.mapper';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class PrismaTagRepository implements ITagRepository {
    constructor(@Inject(PrismaService) private readonly db: PrismaClient) {}

    async findAll(): Promise<Tag[]> {
        const rows = await this.db.tag.findMany();
        return rows.map((row) => {
            return TagMapper.toDomain(row);
        });
    }

    async findById(id: Id): Promise<Tag | null> {
        const row = await this.db.tag.findUnique({ where: { id: id.toValue() } });
        return row ? TagMapper.toDomain(row) : null;
    }

    async isInUse(id: Id): Promise<boolean> {
        return (await this.db.taskTag.findFirst({ where: { tagId: id.toValue() } })) !== null;
    }

    async create(tag: Tag): Promise<Tag> {
        const row = await this.db.tag.create({ data: TagMapper.toPersistence(tag) });
        return TagMapper.toDomain(row);
    }

    async update(tag: Tag): Promise<Tag> {
        const result = await this.db.tag.updateMany({
            where: { id: tag.id.toValue() },
            data: TagMapper.toPersistence(tag),
        });
        if (!result.count) {
            throw new Error('Tag not found during update');
        }
        return tag;
    }

    async delete(id: Id): Promise<void> {
        try {
            await this.db.tag.deleteMany({ where: { id: id.toValue() } });
        } catch (error) {
            if (await this.isInUse(id)) {
                throw new TagInUseException();
            }
            throw error;
        }
    }
}
