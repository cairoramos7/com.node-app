import { MissingArgumentException } from '@/shared/domain/exception/missing-argument.exception';
import { TagInUseException } from '@/modules/tag/domain/exception/tag-in-use.exception';
import { Id } from '@/shared/domain/value-object/id.vo';

export interface TagProps {
    name: string;
    color: string;
}

export class Tag {
    public readonly id: Id;
    private _name: string;
    private _color: string;

    get name(): string {
        return this._name;
    }
    get color(): string {
        return this._color;
    }

    private constructor(id: Id, props: TagProps) {
        this.id = id;
        this._name = props.name;
        this._color = props.color;
        this.validate();
    }

    static create(id: Id, props: TagProps): Tag {
        return new Tag(id, props);
    }

    rename(name: string): void {
        this.update({ name });
    }

    update(props: Partial<TagProps>): void {
        const previous = { name: this._name, color: this._color };
        this._name = props.name !== undefined ? props.name : this._name;
        this._color = props.color !== undefined ? props.color : this._color;
        try {
            this.validate();
        } catch (error) {
            this._name = previous.name;
            this._color = previous.color;
            throw error;
        }
    }

    ensureCanBeDeleted(inUse: boolean): void {
        if (inUse) {
            throw new TagInUseException();
        }
    }

    toJson() {
        return { id: this.id.toValue(), name: this.name, color: this.color };
    }

    private validate(): void {
        if (!this.name?.trim()) {
            throw new MissingArgumentException('name');
        }
        if (!this.color?.trim()) {
            throw new MissingArgumentException('color');
        }
    }
}
