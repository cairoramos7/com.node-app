import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { relative, resolve } from 'path';

type Preset = 'basic' | 'http' | 'full';

interface Options {
    dryRun: boolean;
    name: string;
    noDatabase: boolean;
    preset: Preset;
}

const projectRoot = resolve(__dirname, '..');
const modulesRoot = resolve(projectRoot, 'src/modules');
const validName = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

function printHelp(): void {
    console.log(`
Usage:
  pnpm make:module <module-name> -- --preset=<basic|http|full> [--no-db] [--dry-run]

Presets:
  basic  Domain and application core only.
  http   HTTP CRUD module with persistence by default.
  full   HTTP CRUD module with persistence and an external-service adapter.

Options:
  --no-db    Removes persistence files. Valid only with --preset=http.
  --dry-run  Shows the files that would be created without writing them.
`);
}

function readOptionValue(args: string[], option: string): string | undefined {
    const inline = args.find((arg) => {
        return arg.startsWith(`${option}=`);
    });
    if (inline) {
        return inline.slice(option.length + 1);
    }

    const index = args.indexOf(option);
    return index >= 0 ? args[index + 1] : undefined;
}

function parseOptions(args: string[]): Options {
    if (args.includes('--help') || args.includes('-h')) {
        printHelp();
        process.exit(0);
    }

    const name = args.find((arg, index) => {
        if (arg.startsWith('-') || (index > 0 && args[index - 1] === '--preset')) {
            return false;
        }
        return true;
    });
    const preset = readOptionValue(args, '--preset') ?? 'http';
    const noDatabase = args.includes('--no-db');
    const dryRun = args.includes('--dry-run');

    if (!name || !validName.test(name)) {
        throw new Error('Module name must use kebab-case, for example "currency-rate".');
    }

    if (!['basic', 'http', 'full'].includes(preset)) {
        throw new Error('Preset must be one of: basic, http, full.');
    }

    if (noDatabase && preset !== 'http') {
        throw new Error('--no-db is valid only with the http preset.');
    }

    return { dryRun, name, noDatabase, preset: preset as Preset };
}

function toPascalCase(value: string): string {
    return value
        .split('-')
        .map((part) => {
            return `${part[0].toUpperCase()}${part.slice(1)}`;
        })
        .join('');
}

function pluralize(value: string): string {
    if (value.endsWith('y') && !/[aeiou]y$/.test(value)) {
        return `${value.slice(0, -1)}ies`;
    }

    if (/(s|x|z|ch|sh)$/.test(value)) {
        return `${value}es`;
    }

    return `${value}s`;
}

function addFile(files: Map<string, string>, path: string, content = ''): void {
    files.set(path, content);
}

function createDomainTemplate(moduleName: string, className: string): string {
    return `// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Create${className}Input {
    // TODO: Define the fields required by the ${moduleName} domain.
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Update${className}Input {
    // TODO: Define the fields that the ${moduleName} domain allows to change.
}

export interface Persisted${className} {
    id: string;
}

/**
 * Domain entity template. Add domain fields and enforce its invariants here.
 * Never add HTTP, ORM, database, or provider-specific details.
 */
export class ${className} {
    private constructor(public readonly id: string | null) {}

    static create(_input: Create${className}Input): ${className} {
        // TODO: Validate creation invariants before constructing the entity.
        return new ${className}(null);
    }

    static restore(input: Persisted${className}): ${className} {
        return new ${className}(input.id);
    }

    update(_input: Update${className}Input): void {
        // TODO: Validate update invariants and mutate permitted domain fields.
    }
}
`;
}

function createFiles(options: Options): Map<string, string> {
    const files = new Map<string, string>();
    const moduleRoot = resolve(modulesRoot, options.name);
    const className = toPascalCase(options.name);
    const hasHttp = options.preset !== 'basic';
    const hasDatabase = hasHttp && !options.noDatabase;
    const isFull = options.preset === 'full';

    addFile(
        files,
        resolve(moduleRoot, 'domain', `${options.name}.ts`),
        createDomainTemplate(options.name, className)
    );
    addFile(
        files,
        resolve(moduleRoot, 'application', 'ports', 'inbound', `${options.name}.use-case.ts`),
        `/**
 * Inbound port: describe an operation offered by the ${options.name} module.
 * Add input and output types when the use case is known.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ${className}UseCase {}
`
    );
    addFile(files, resolve(moduleRoot, 'infrastructure', `.gitkeep`));

    if (!hasHttp) {
        addFile(files, resolve(moduleRoot, 'application', 'use-cases', `.gitkeep`));
    }

    if (hasDatabase) {
        addFile(
            files,
            resolve(
                moduleRoot,
                'application',
                'ports',
                'outbound',
                `${options.name}-repository.ts`
            ),
            `import { ${className} } from '../../../domain/${options.name}';

/** Outbound port. The application depends on this interface, never on Mongoose. */
export interface ${className}Repository {
    findById(id: string): Promise<${className} | null>;
    findAll(): Promise<${className}[]>;
    save(entity: ${className}): Promise<${className}>;
    delete(id: string): Promise<void>;
}
`
        );
        const useCasesPath = resolve(moduleRoot, 'application', 'use-cases');
        const pluralName = pluralize(options.name);

        addFile(
            files,
            resolve(useCasesPath, `create-${options.name}.use-case.ts`),
            `import { ${className}, Create${className}Input } from '../../domain/${options.name}';
import { ${className}Repository } from '../ports/outbound/${options.name}-repository';

export default class Create${className}UseCase {
    constructor(private readonly repository: ${className}Repository) {}

    async execute(input: Create${className}Input): Promise<${className}> {
        const entity = ${className}.create(input);
        return this.repository.save(entity);
    }
}
`
        );
        addFile(
            files,
            resolve(useCasesPath, `get-${options.name}-by-id.use-case.ts`),
            `import { ${className} } from '../../domain/${options.name}';
import { ${className}Repository } from '../ports/outbound/${options.name}-repository';

export default class Get${className}ByIdUseCase {
    constructor(private readonly repository: ${className}Repository) {}

    async execute(id: string): Promise<${className} | null> {
        return this.repository.findById(id);
    }
}
`
        );
        addFile(
            files,
            resolve(useCasesPath, `get-all-${pluralName}.use-case.ts`),
            `import { ${className} } from '../../domain/${options.name}';
import { ${className}Repository } from '../ports/outbound/${options.name}-repository';

export default class GetAll${toPascalCase(pluralName)}UseCase {
    constructor(private readonly repository: ${className}Repository) {}

    async execute(): Promise<${className}[]> {
        return this.repository.findAll();
    }
}
`
        );
        addFile(
            files,
            resolve(useCasesPath, `update-${options.name}.use-case.ts`),
            `import { ${className}, Update${className}Input } from '../../domain/${options.name}';
import { ${className}Repository } from '../ports/outbound/${options.name}-repository';

export default class Update${className}UseCase {
    constructor(private readonly repository: ${className}Repository) {}

    async execute(id: string, input: Update${className}Input): Promise<${className}> {
        const entity = await this.repository.findById(id);

        if (!entity) {
            throw new Error('${className} not found');
        }

        entity.update(input);
        return this.repository.save(entity);
    }
}
`
        );
        addFile(
            files,
            resolve(useCasesPath, `delete-${options.name}.use-case.ts`),
            `import { ${className}Repository } from '../ports/outbound/${options.name}-repository';

export default class Delete${className}UseCase {
    constructor(private readonly repository: ${className}Repository) {}

    async execute(id: string): Promise<void> {
        await this.repository.delete(id);
    }
}
`
        );
        addFile(
            files,
            resolve(moduleRoot, 'infrastructure', 'repository', `${options.name}.model.ts`),
            `/** Mongoose schema/model for ${className}. Define persistence fields here. */
export {};
`
        );
        addFile(
            files,
            resolve(
                moduleRoot,
                'infrastructure',
                'repository',
                `mongoose-${options.name}-repository.adapter.ts`
            ),
            `/**
 * Mongoose outbound adapter for the ${className}Repository port.
 * Implement the port after the domain model and use cases are defined.
 */
export {};
`
        );
    }

    if (isFull) {
        addFile(
            files,
            resolve(moduleRoot, 'application', 'ports', 'outbound', `${options.name}-provider.ts`),
            `/** Outbound port for a service external to this module. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ${className}Provider {}
`
        );
        addFile(files, resolve(moduleRoot, 'infrastructure', 'integrations', `.gitkeep`));
    }

    if (hasHttp) {
        addFile(
            files,
            resolve(moduleRoot, 'infrastructure', 'http', `${options.name}.controller.ts`),
            `import { Request, Response } from 'express';

/**
 * HTTP inbound adapter. Translate Express input to an application inbound port.
 * Do not place business rules in this file.
 */
export default class ${className}Controller {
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
            message: '${className} HTTP adapter has not been connected to a use case yet.',
        });
    }
}
`
        );
        addFile(
            files,
            resolve(moduleRoot, 'infrastructure', 'http', `${options.name}.routes.ts`),
            `import { Router } from 'express';
import ${className}Controller from './${options.name}.controller';

/** Mount this adapter from src/app.ts after composing its dependencies. */
export default function create${className}Routes(controller: ${className}Controller): Router {
    const router = Router();

    router.get('/', controller.list);
    router.get('/:id', controller.findById);
    router.post('/', controller.create);
    router.put('/:id', controller.update);
    router.delete('/:id', controller.delete);

    return router;
}
`
        );
        addFile(
            files,
            resolve(moduleRoot, 'infrastructure', 'http', `${options.name}.schemas.ts`),
            `/** HTTP request validation schemas for the ${options.name} module. */
export {};
`
        );
    }

    return files;
}

function writeFiles(files: Map<string, string>, dryRun: boolean): void {
    for (const [path, content] of files) {
        const displayPath = relative(projectRoot, path);
        console.log(`${dryRun ? 'Would create' : 'Created'} ${displayPath}`);

        if (!dryRun) {
            mkdirSync(resolve(path, '..'), { recursive: true });
            writeFileSync(path, content, { encoding: 'utf8', flag: 'wx' });
        }
    }
}

function main(): void {
    try {
        const options = parseOptions(process.argv.slice(2));
        const modulePath = resolve(modulesRoot, options.name);

        if (existsSync(modulePath)) {
            throw new Error(`Module already exists: ${relative(projectRoot, modulePath)}`);
        }

        const files = createFiles(options);
        writeFiles(files, options.dryRun);
        console.log(
            options.dryRun
                ? '\nDry run complete. No files were created.'
                : `\nModule "${options.name}" created. Mount its routes and dependencies in src/app.ts.`
        );
    } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exitCode = 1;
    }
}

main();
