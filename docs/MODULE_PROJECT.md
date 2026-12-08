# Módulo Project

> **Estado: implementado.** Project e Task são agregados separados, ligados por `Task.projectId`. O domínio de um não importa o outro.

## API e regras

| Operação              | Comportamento                                                                   |
| --------------------- | ------------------------------------------------------------------------------- |
| `POST /project`       | Cria um projeto com `name`, `description` e `maxTasks` opcional; retorna `201`. |
| `GET /project`        | Lista projetos; retorna uma lista vazia quando não houver registros.            |
| `GET /project/:id`    | Busca por ID ou retorna `404` se o ID válido não existir.                       |
| `PATCH /project/:id`  | Atualiza `name` e/ou `description`; campos omitidos permanecem inalterados.     |
| `DELETE /project/:id` | Exclui o projeto e retorna `204` quando a operação no banco é bem-sucedida.     |

A entidade exige nome e descrição não vazios e `maxTasks` inteiro positivo. O limite padrão na criação é 20 e não pode ser alterado pelo PATCH. Em caso de atualização inválida, a entidade restaura seu estado anterior. IDs inválidos são tratados pelo value object `Id`.

## Relação com Task

Na criação ou transferência de uma tarefa, `PrismaTaskRepository` busca o projeto e a quantidade de tarefas dentro da transação e chama `Project.ensureCanAddTask`. O projeto ausente resulta em `404`; capacidade esgotada lança exceção de domínio, traduzida para `400`. As transações de Task são serializadas por instância de Prisma Client dentro do processo; acessos concorrentes ao SQLite ainda podem falhar por contenção e não possuem política de repetição documentada.

A chave estrangeira do banco restringe a exclusão de um projeto com tarefas associadas. Ainda não há tratamento específico dessa falha no fluxo de Project: uma violação de integridade não tratada pode resultar em `500`. A política de negócio e a resposta HTTP para esse caso precisam ser definidas antes de serem apresentadas como comportamento garantido da API.

## Composição

`ProjectModule` registra `IProjectRepository` com `PrismaProjectRepository`. O mapper converte entre os registros e a entidade; controllers serializam com `toJson()`. Veja [TASK_MODULE_STRUCTURE.md](./TASK_MODULE_STRUCTURE.md) e [PRISMA_INTEGRATION.md](./PRISMA_INTEGRATION.md).
