import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

interface TagRow {
    id: string;
    name: string;
    color: string;
}

export class TagMapper {
    static toDomain(row: TagRow): Tag {
        return Tag.create(Id.from(row.id), { name: row.name, color: row.color });
    }

    static toPersistence(tag: Tag): TagRow {
        return tag.toJson();
    }
}
