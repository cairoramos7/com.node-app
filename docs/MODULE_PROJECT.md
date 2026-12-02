# Módulo Project

O que pratica: **fronteira de agregado** — decidir o que entra dentro de um aggregate root e o que fica como agregado separado, e o que fazer quando uma regra de negócio precisa olhar os dois ao mesmo tempo.

## Decisão de design

Duas opções possíveis pra "Project tem várias Task":

- **A. `Task` dentro do agregado `Project`** — `Project` carregaria `tasks: Task[]` internamente, e toda mudança em uma task passaria por `project.addTask()`/`project.updateTask()`. Só existiria `IProjectRepository`, nenhum `ITaskRepository` próprio.
- **B. `Project` e `Task` são agregados separados**, ligados por `Task.projectId: Id`. Cada um com seu próprio repository.

Como `Task` já existe como agregado independente (tem rota própria `/task`, repository próprio, dispara os próprios eventos), a opção **B** é a que não contradiz o que já foi construído — e é também o padrão mais comum: agregados tendem a ser pequenos, e "todas as tasks do sistema" não é algo que caiba dentro de um único `Project` carregado na memória de uma vez.

Isso cria o problema de verdade que esse módulo serve pra praticar: uma regra como **"um projeto não pode ter mais de 20 tasks"** não pode ser validada só dentro de `Project` (ele não sabe quantas tasks tem) nem só dentro de `Task` (ela não sabe quantas irmãs tem). Isso é um **Domain Service** — uma classe que recebe os dois repositories e coordena a regra, chamada pelo use case antes de criar a task.

## Estrutura de arquivos

```
src/modules/project/
├── project.module.ts
├── domain/
│   ├── entity/
│   │   └── project.entity.ts
│   ├── repository/
│   │   └── project.repository.interface.ts
│   └── service/
│       └── task-limit.domain-service.ts
├── application/
│   ├── dto/create-project.dto.ts
│   └── use-case/create-project.use-case.ts
└── infrastructure/
    ├── controller/project.controller.ts
    └── repository/in-memory-project.repository.ts
```

## Passo a passo

### 1. `domain/entity/project.entity.ts`

Mesmo esqueleto de `Task`/`User`: construtor privado, `validate()`, `toJson()`.

```ts
export interface ProjectProps {
    name: string;
    maxTasks: number;
}

export class Project extends AggregateRoot {
    public readonly id: Id;
    public name: string;
    public readonly maxTasks: number;

    private constructor(id: Id, props: ProjectProps) {
        super();
        this.id = id;
        this.name = props.name;
        this.maxTasks = props.maxTasks;
        this.validate();
    }

    static create(id: Id, props: { name: string; maxTasks?: number }): Project {
        return new Project(id, { name: props.name, maxTasks: props.maxTasks ?? 20 });
    }

    toJson() {
        return { id: this.id.toValue(), name: this.name, maxTasks: this.maxTasks };
    }

    private validate(): void {
        if (!this.name?.trim()) {
            throw new MissingArgumentException('name');
        }
    }
}
```

### 2. `domain/service/task-limit.domain-service.ts`

O Domain Service não é `@Injectable()` do Nest por natureza — é uma classe de domínio, testável sem framework, que recebe os repositórios como parâmetros do método (não no construtor, pra não acoplar com DI):

```ts
import { ITaskRepository } from '../../../task/domain/repository/task.repository.interface.js';
import { Project } from '../entity/project.entity.js';
import { InvalidException } from '../../../../shared/domain/exception/invalid.exception.js';

export class TaskLimitDomainService {
    static async assertCanAddTask(project: Project, taskRepository: ITaskRepository): Promise<void> {
        const tasks = await taskRepository.findAllByProjectId(project.id);

        if (tasks.length >= project.maxTasks) {
            throw new InvalidException(`Project reached its limit of ${project.maxTasks} tasks`);
        }
    }
}
```

Isso implica adicionar `findAllByProjectId(projectId: Id): Promise<Task[]>` em `ITaskRepository` — é a única mudança no módulo Task.

### 3. Use case que usa o Domain Service

```ts
// create-task-in-project.use-case.ts, no módulo task (ou num use case composto)
@Injectable()
export class CreateTaskInProjectUseCase {
    constructor(
        private readonly taskRepository: ITaskRepository,
        private readonly projectRepository: IProjectRepository,
    ) {}

    async execute(projectId: string, dto: CreateTaskDto) {
        const project = await this.projectRepository.findById(Id.from(projectId));

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        await TaskLimitDomainService.assertCanAddTask(project, this.taskRepository);

        const task = Task.create(Id.generate(), { title: dto.title, projectId: project.id });

        return this.taskRepository.create(task);
    }
}
```

Note que nem `Project` nem `Task` conhecem um ao outro diretamente — quem conhece os dois é o use case (orquestração) e o Domain Service (regra que precisa dos dois).

### 4. Resto do módulo

`domain/repository/project.repository.interface.ts`, DTO, controller, `in-memory-project.repository.ts` e `project.module.ts` seguem exatamente o mesmo padrão de `Task` (ver `docs/TASK_MODULE_STRUCTURE.md`).

## Exercício depois de implementar

Tente fazer essa regra ("máximo de 20 tasks") sem o Domain Service, colocando a contagem direto no use case. Depois compare: o que esse teste perde em isolamento? (Resposta: fica impossível testar a regra "máximo de tasks" sem montar o use case inteiro com os dois repositories mockados — com o Domain Service, você testa a regra isolada, passando fakes simples.)
