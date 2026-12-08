# Estrutura do módulo Task

> **Estado: implementado.** Este guia descreve o módulo atual. As regras para novos módulos estão em [AGENTS.md](../AGENTS.md).

## Organização e fluxo

`src/modules/task` separa entidade e porta de repositório em `domain`, DTOs e casos de uso em `application`, controller, mapper e repositório Prisma em `infrastructure`. `TaskModule` registra `ITaskRepository` com `PrismaTaskRepository` e importa `TagModule` para consultar tags.

Na criação, o controller recebe o DTO, o caso de uso transforma o ID do projeto e cria a entidade, o repositório persiste a tarefa e o controller devolve `toJson()`. Busca, alteração e exclusão verificam a existência da tarefa no caso de uso; a entidade aplica e valida suas próprias alterações.

## API

| Operação                       | Comportamento                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| `POST /task`                   | Cria uma tarefa com `title` e `projectId` opcional; `done` começa como `false`.    |
| `GET /task`                    | Lista tarefas.                                                                     |
| `GET /task/:id`                | Retorna uma tarefa ou `404` para ID válido inexistente.                            |
| `PATCH /task/:id`              | Atualiza `title`, `done` e/ou `projectId`; campos omitidos permanecem inalterados. |
| `DELETE /task/:id`             | Exclui a tarefa e retorna `204`.                                                   |
| `POST /task/:id/tags/:tagId`   | Associa uma tag existente e retorna a tarefa.                                      |
| `DELETE /task/:id/tags/:tagId` | Remove a associação e retorna `204`; a remoção do vínculo é idempotente.           |
| `GET /task/:id/tags`           | Retorna a tarefa com a lista de tags resolvidas.                                   |

Em `PATCH`, `projectId: null` remove o projeto; omitir o campo mantém a associação. `title` e `done` não aceitam `null`. O título deve ter conteúdo não vazio após remover espaços para validação. O campo `tagIds` na resposta contém strings e é mantido pelas rotas de associação, não pelo PATCH comum.

## Relações e persistência

Project e Task são agregados separados. Na criação e na transferência de tarefas, o repositório verifica a existência e a capacidade do projeto dentro da transação. Consulte [MODULE_PROJECT.md](./MODULE_PROJECT.md) para as regras e limitações.

Task guarda IDs de tags, não uma cópia de seus dados. `TagModule` verifica o uso pela própria porta de repositório e não importa `TaskModule`. `TaskMapper` reconstrói os IDs da tabela `TaskTag`; o repositório aplica em transação as associações adicionadas ou removidas desde a leitura. Isso preserva alterações em tags diferentes de uma cópia anterior, mas não constitui controle geral de versão para todas as alterações concorrentes.

## Convenções

- `Id` e exceções de domínio vivem em `shared/domain`; o domínio não conhece HTTP nem Prisma.
- `create` inicializa uma tarefa; `restore` reconstrói estado persistido. `toJson()` transforma IDs em strings.
- DTOs ficam em `application/dto`; o domínio e o repositório não recebem DTOs.
- `AllExceptionsFilter` traduz exceções de domínio para `400`, preserva o status de exceções HTTP e trata erros inesperados como `500`.
- O projeto não possui mecanismo de eventos de domínio; Task não publica eventos atualmente.

Veja [MODULE_TAG.md](./MODULE_TAG.md) para regras de associação e exclusão e [PRISMA_INTEGRATION.md](./PRISMA_INTEGRATION.md) para o banco.
