# Comment (dentro de Task)

O que pratica: **Entity vs Aggregate Root** — `Comment` tem identidade própria (`id`), mas não é um aggregate root. Não tem repository próprio, não tem rota própria, não dispara evento próprio. Só existe dentro de `Task`, e só é alterado através dela.

Esse não é um módulo novo — não cria `src/modules/comment`. Vive dentro do módulo Task.

## Decisão de design

A regra de aggregate root: **tudo que precisa ficar consistente junto, numa única operação, mora dentro do mesmo aggregate root.** Um comentário não existe sem a task — não faz sentido ter `GET /comment/:id` avulso, nem apagar uma task e deixar os comentários soltos no banco. Por isso `Comment` fica dentro de `Task`, nunca como agregado separado (diferente de `Tag`, que decidiu o contrário — compare os dois guias).

Consequência prática: `ITaskRepository.update(task)` precisa persistir a task **e** os comentários dela juntos, numa única chamada — é o que "consistência dentro do aggregate" quer dizer.

## O que muda em `Task`

### 1. `domain/entity/comment.entity.ts`

Fica dentro de `domain/entity`, junto com `task.entity.ts` — não tem pasta própria de módulo.

```ts
export interface CommentProps {
    text: string;
    authorId: Id;
}

export class Comment {
    public readonly id: Id;
    public readonly text: string;
    public readonly authorId: Id;

    private constructor(id: Id, props: CommentProps) {
        this.id = id;
        this.text = props.text;
        this.authorId = props.authorId;
        this.validate();
    }

    static create(id: Id, props: CommentProps): Comment {
        return new Comment(id, props);
    }

    toJson() {
        return { id: this.id.toValue(), text: this.text, authorId: this.authorId.toValue() };
    }

    private validate(): void {
        if (!this.text?.trim()) {
            throw new MissingArgumentException('text');
        }
    }
}
```

Note que `Comment` **não estende `AggregateRoot`** — ele não registra domain events próprios. Se um comentário novo precisar disparar um evento (`TaskCommentAddedEvent`, por exemplo), é a `Task` quem registra, porque é ela o aggregate root.

### 2. `Task` passa a guardar os comentários

```ts
export class Task extends AggregateRoot {
    // ...campos existentes
    private readonly comments: Comment[] = [];

    addComment(id: Id, props: CommentProps): void {
        const comment = Comment.create(id, props);
        this.comments.push(comment);

        this.addDomainEvent(new TaskCommentAddedEvent(this.id.toValue(), comment.toJson()));
    }

    removeComment(commentId: Id): void {
        const index = this.comments.findIndex((c) => c.id.equals(commentId));

        if (index === -1) {
            throw new InvalidException('Comment not found in this task');
        }

        this.comments.splice(index, 1);
    }

    toJson(): TaskJson {
        return {
            // ...campos existentes
            comments: this.comments.map((c) => c.toJson()),
        };
    }
}
```

### 3. Use case

Não existe `CreateCommentUseCase` separado. É um método novo no fluxo de `Task`:

```ts
@Injectable()
export class AddCommentToTaskUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute(taskId: string, text: string, authorId: string) {
        const task = await this.taskRepository.findById(Id.from(taskId));

        if (!task) {
            throw new NotFoundException('Task not found');
        }

        task.addComment(Id.generate(), { text, authorId: Id.from(authorId) });

        return this.taskRepository.update(task);
    }
}
```

### 4. Rota

`POST /task/:id/comment` no `TaskController` — não é um controller novo, é uma rota nova no controller que já existe.

## Problema real que isso expõe

Com `InMemoryTaskRepository`, guardar `comments` dentro do `Map<string, Task>` é de graça — é o mesmo objeto JS. Com um banco relacional (Prisma), isso vira duas tabelas (`Task` e `Comment`, com `taskId` como FK), e `TaskMapper.toDomain`/`toPersistence` (ver `docs/PRISMA_INTEGRATION.md`) precisam montar/desmontar a lista de comentários junto com a task, numa única transação — exatamente a consequência de "consistência dentro do aggregate" citada acima.

## Exercício depois de implementar

Tente apagar um comentário que não existe (`removeComment` com um id errado) e confirme que o erro vem como `InvalidException` → `400` (via `AllExceptionsFilter`), não como `500`. Se vier 500, alguma camada está deixando o erro escapar sem passar pelo filtro.
