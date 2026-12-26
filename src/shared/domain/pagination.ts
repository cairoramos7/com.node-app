export interface PageRequest {
    page: number;
    perPage: number;
}

export interface Page<T> {
    items: T[];
    total: number;
}

export type Trashed = 'without' | 'with' | 'only';

const positive = (value: unknown, fallback: number, max: number): number => {
    const parsed = typeof value === 'string' ? Number(value) : NaN;
    return Number.isInteger(parsed) && parsed >= 1 && parsed <= max ? parsed : fallback;
};

export const toPageRequest = (query: Record<string, unknown>): PageRequest => {
    return {
        page: positive(query.page, 1, Number.MAX_SAFE_INTEGER),
        perPage: positive(query.perPage, 20, 100),
    };
};

export const toTrashed = (value: unknown): Trashed => {
    return value === 'with' || value === 'only' ? value : 'without';
};
