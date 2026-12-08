import { describe, expect, it } from 'vitest';
import { Project } from '@/modules/project/domain/entity/project.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

describe('Project', () => {
    it('preserves valid state when updating fails', () => {
        const project = Project.create(Id.generate(), {
            name: 'Project',
            description: 'Description',
        });
        expect(() => {
            project.update({ name: 'New', description: ' ' });
        }).toThrow();
        expect(project.toJson()).toMatchObject({ name: 'Project', description: 'Description' });
    });
});
