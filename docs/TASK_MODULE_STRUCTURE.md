# Estrutura do módulo Task

Este guia descreve o módulo como referência para novos recursos. As regras obrigatórias estão em [AGENTS.md](../AGENTS.md); o código é a fonte de verdade para o estado executável.

## Organização e fluxo

`src/modules/task` separa entidade e porta de repositório em `domain`, DTOs e casos de uso em `application`, controller, mapper e repositórios em `infrastructure`. `task.module.ts` conecta as dependências do Nest.

Para criar uma tarefa, o controller recebe `CreateTaskDto`, o caso de uso transforma IDs e cria a entidade, o repositório salva a entidade e o controller devolve `toJson()`. Para busca, alteração e exclusão, o caso de uso procura o ID e lança `NotFoundException` se não existir. A entidade aplica e valida suas próprias alterações.

Task e Project são agregados separados: `Task.projectId` guarda um `Id` ou `null`; o domínio de Task não importa Project. Na criação e na transferência de tarefas, o repositório verifica a existência do projeto e aplica a regra de capacidade da entidade Project dentro da transação.

## Operações e persistência

Task expõe `POST /task`, `GET /task`, `GET /task/:id`, `PATCH /task/:id` e `DELETE /task/:id`. A porta `ITaskRepository` define `findAll`, `findById`, `create`, `update` e `delete`. As escritas recebem entidades; busca e exclusão usam `Id`.

`TaskModule` registra `ITaskRepository` com a implementação `PrismaTaskRepository` e importa `TagModule` para consultar tags. Tag verifica o uso de seus IDs pela própria porta de repositório, sem depender do módulo Task. `TaskMapper` reconstrói os IDs das tags pela tabela `TaskTag`; as alterações de tarefa e associações são gravadas em transação, aplicando apenas as associações adicionadas ou removidas desde a leitura para preservar alterações concorrentes. `InMemoryTaskRepository` continua disponível para testes.

Tags são associadas por ID e persistidas no SQLite; a desassociação é idempotente. Na atualização, `projectId: null` remove o projeto, enquanto omiti-lo o mantém. Consulte [MODULE_TAG.md](./MODULE_TAG.md) para o escopo e as pendências.

## Convenções aplicadas

- `Id` e exceções de domínio vivem em `shared/domain`. O domínio não conhece HTTP nem Prisma.
- `create` inicializa os valores de uma nova tarefa; `restore` reconstrói estado existente. A serialização converte IDs para strings.
- DTOs ficam em `application/dto`; o domínio e o repositório não recebem DTOs.
- Imports usam `@/...`, sem extensão; o mesmo diretório pode usar import relativo sem extensão.
- `AllExceptionsFilter` converte exceções de domínio em `400`, preserva o status de exceções HTTP e trata erros inesperados como `500`.
- Novos módulos de recursos seguem o CRUD completo e as regras de testes e validação em [AGENTS.md](../AGENTS.md).
