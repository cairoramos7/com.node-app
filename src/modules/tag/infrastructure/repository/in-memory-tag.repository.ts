import { Injectable } from '@nestjs/common';
import { TagInUseException } from '@/modules/tag/domain/exception/tag-in-use.exception';
import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { ITagRepository } from '@/modules/tag/domain/repository/tag.repository.interface';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class InMemoryTagRepository implements ITagRepository {
    private readonly tags = new Map<string, Tag>();

    constructor(private readonly checkUsage: (id: Id) => Promise<boolean>) {}

    async findAll(): Promise<Tag[]> {
        return Array.from(this.tags.values());
    }

    async findById(id: Id): Promise<Tag | null> {
        return this.tags.get(id.toValue()) ?? null;
    }

    async isInUse(id: Id): Promise<boolean> {
        return this.checkUsage(id);
    }

    async create(tag: Tag): Promise<Tag> {
        this.tags.set(tag.id.toValue(), tag);
        return tag;
    }

    async update(tag: Tag): Promise<Tag> {
        this.tags.set(tag.id.toValue(), tag);
        return tag;
    }
    async delete(id: Id): Promise<void> {
        if (await this.isInUse(id)) {
            throw new TagInUseException();
        }
        this.tags.delete(id.toValue());
    }
}
