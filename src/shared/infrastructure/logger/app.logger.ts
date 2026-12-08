import { ConsoleLogger } from '@nestjs/common';

const SILENCED_CONTEXTS = ['RouterExplorer', 'RoutesResolver', 'InstanceLoader'];

export class AppLogger extends ConsoleLogger {
    log(message: unknown, ...optionalParams: unknown[]): void {
        if (this.isSilenced(optionalParams)) {
            return;
        }

        super.log(message, ...optionalParams);
    }

    private isSilenced(optionalParams: unknown[]): boolean {
        const context = optionalParams[optionalParams.length - 1];

        return typeof context === 'string' && SILENCED_CONTEXTS.includes(context);
    }
}
