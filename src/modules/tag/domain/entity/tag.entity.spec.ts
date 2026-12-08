import { describe, expect, it } from 'vitest';
import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

describe('Tag', () => {
    it('preserves valid state when updating fails', () => {
        const tag = Tag.create(Id.generate(), { name: 'Tag', color: 'blue' });
        expect(() => {
            tag.update({ name: 'Changed', color: ' ' });
        }).toThrow();
        expect(tag.toJson()).toMatchObject({ name: 'Tag', color: 'blue' });
    });
});
