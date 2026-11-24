import { Request, Response } from 'express';

/**
 * HTTP inbound adapter. Translate Express input to an application inbound port.
 * Do not place business rules in this file.
 */
export default class TaskController {
    list = async (_request: Request, response: Response): Promise<void> => {
        this.notImplemented(response);
    };

    findById = async (_request: Request, response: Response): Promise<void> => {
        this.notImplemented(response);
    };

    create = async (_request: Request, response: Response): Promise<void> => {
        this.notImplemented(response);
    };

    update = async (_request: Request, response: Response): Promise<void> => {
        this.notImplemented(response);
    };

    delete = async (_request: Request, response: Response): Promise<void> => {
        this.notImplemented(response);
    };

    private notImplemented(response: Response): void {
        response.status(501).json({
            message: 'Task HTTP adapter has not been connected to a use case yet.',
        });
    }
}
