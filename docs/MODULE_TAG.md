# Módulo Tag

O que pratica: **Value Object vs Entity** — o mesmo conceito ("tag") pode ser modelado dos dois jeitos, e a escolha certa depende de uma pergunta só: a tag tem ciclo de vida próprio?

## Decisão de design

Duas opções:

- **A. Tag como Value Object.** Sem id, sem repository, sem rota própria. `Task` guarda `tags: TagLabel[]` direto. Duas tasks com a tag `"urgente"` têm dois objetos `TagLabel` diferentes, mas iguais por valor (`equals()` compara o texto). Se quiser renomear "urgente" pra "crítico" em todo o sistema, não tem como — não existe "a tag urgente" como uma coisa só, só existem vários rótulos de texto repetidos.
- **B. Tag como Entity/Aggregate Root.** Tem `id`, repository próprio (`ITagRepository`), rota própria (`/tag`). Renomear uma tag é um `update` nela, e some em todo lugar que referencia aquele `id`. `Task` guarda `tagIds: Id[]`, não os objetos.

Vá de **B** pra esse exercício — é o que te dá o contraste de verdade com `Id`/`Email`/`DateVO` (que são VOs). Se, depois de implementar, você sentir que B está pesado demais pro que precisa, volte pra A — essa decisão reversível, dependendo da necessidade real, é o ponto principal do exercício.

## Estrutura de arquivos

```
src/modules/tag/
├── tag.module.ts
├── domain/
│   ├── entity/tag.entity.ts
│   └── repository/tag.repository.interface.ts
├── application/
│   ├── dto/create-tag.dto.ts
│   └── use-case/
│       ├── create-tag.use-case.ts
│       └── get-all-tags.use-case.ts
└── infrastructure/
    ├── controller/tag.controller.ts
    └── repository/in-memory-tag.repository.ts
```

## Passo a passo

### 1. `domain/entity/tag.entity.ts`

```ts
export interface TagProps {
    name: string;
    color: string;
}

export class Tag extends AggregateRoot {
    public readonly id: Id;
    public name: string;
    public color: string;

    private constructor(id: Id, props: TagProps) {
        super();
        this.id = id;
        this.name = props.name;
        this.color = props.color;
        this.validate();
    }

    static create(id: Id, props: TagProps): Tag {
        return new Tag(id, props);
    }

    rename(name: string): void {
        this.name = name;
        this.validate();
    }

    toJson() {
        return { id: this.id.toValue(), name: this.name, color: this.color };
    }

    private validate(): void {
        if (!this.name?.trim()) {
            throw new MissingArgumentException('name');
        }
    }
}
```

### 2. `Task` passa a ter `tagIds`

```ts
export interface TaskProps {
    title: string;
    done: boolean;
    tagIds: Id[];
}
```

Referência por `id`, igual `ownerId` no módulo User — `Task` nunca guarda `Tag[]` (objeto), só os ids.

### 3. Endpoint pra associar

Não existe `task.addTag(tag)` direto, porque `Task` não deveria precisar carregar o objeto `Tag` inteiro só pra guardar o id. O use case é que resolve:

```ts
@Injectable()
export class AddTagToTaskUseCase {
    constructor(
        private readonly taskRepository: ITaskRepository,
        private readonly tagRepository: ITagRepository,
    ) {}

    async execute(taskId: string, tagId: string) {
        const task = await this.taskRepository.findById(Id.from(taskId));
        if (!task) throw new NotFoundException('Task not found');

        const tag = await this.tagRepository.findById(Id.from(tagId));
        if (!tag) throw new NotFoundException('Tag not found');

        task.addTagId(tag.id); // método novo em Task, só guarda o Id
        return this.taskRepository.update(task);
    }
}
```

### 4. Resto do módulo

`ITagRepository`, DTO, `GetAllTagsUseCase`, controller e `InMemoryTagRepository` seguem o mesmo padrão de `Task` (ver `docs/TASK_MODULE_STRUCTURE.md`).

## Exercício depois de implementar

Monte o endpoint `GET /task/:id/tags`, que devolve a task com a lista de tags resolvida (`{ ...task.toJson(), tags: [...] }`). Isso exige buscar `task.tagIds`, chamar `tagRepository.findById` pra cada um, e montar a resposta no use case ou controller — nunca dentro de `Task`, que não pode depender do `ITagRepository`.
