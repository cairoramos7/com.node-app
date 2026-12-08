import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

export abstract class ITagRepository {
    abstract findAll(): Promise<Tag[]>;
    abstract findById(id: Id): Promise<Tag | null>;
    abstract isInUse(id: Id): Promise<boolean>;
    abstract create(tag: Tag): Promise<Tag>;
    abstract update(tag: Tag): Promise<Tag>;
    abstract delete(id: Id): Promise<void>;
}
