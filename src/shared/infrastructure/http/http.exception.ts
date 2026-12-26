export interface Detail {
    param: string;
    code: string;
    message: string;
}

export class AuthException extends Error {
    constructor(
        readonly status: 401 | 403 | 429,
        readonly code: string,
        message: string
    ) {
        super(message);
        this.name = 'AuthException';
    }
}

export class ValidationException extends Error {
    constructor(readonly details: [Detail, ...Detail[]]) {
        super(details[0].message);
        this.name = 'ValidationException';
    }
}
