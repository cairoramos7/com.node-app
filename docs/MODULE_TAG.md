# Módulo Tag

> **Estado: implementado.** Tag possui identidade, ciclo de vida e repositório próprios. Task armazena referências por ID, sem importar a entidade Tag em seu domínio e sem guardar um snapshot de nome ou cor.

## API

| Operação          | Comportamento                                                         |
| ----------------- | --------------------------------------------------------------------- |
| `POST /tag`       | Cria uma tag com `name` e `color`; retorna `201` e a tag.             |
| `GET /tag`        | Lista tags; retorna uma lista vazia quando não houver registros.      |
| `GET /tag/:id`    | Retorna uma tag ou `404` se o ID válido não existir.                  |
| `PATCH /tag/:id`  | Atualiza `name` e/ou `color`; campos omitidos permanecem inalterados. |
| `DELETE /tag/:id` | Exclui uma tag sem tarefas associadas e retorna `204`.                |

A entidade exige `name` e `color` com conteúdo não vazio após remover espaços para validação. O DTO de atualização rejeita `null` nesses campos. O código atual não exige formato específico para a cor nem unicidade de nome.

## Associação com Task

- `POST /task/:id/tags/:tagId` verifica a existência das duas entidades, associa a tag e retorna a tarefa. Uma associação repetida não cria duplicata.
- `DELETE /task/:id/tags/:tagId` verifica a existência das duas entidades e retorna `204`, inclusive se não houver associação.
- `GET /task/:id/tags` retorna os dados da tarefa e a lista de tags resolvidas. Uma renomeação aparece na consulta seguinte porque nome e cor não são copiados para Task.

IDs inválidos são tratados pela validação do value object `Id`; IDs válidos não encontrados são tratados como `404`. Nas consultas de tags de uma tarefa, o caso de uso ignora referências que não possam ser resolvidas; o banco ativo protege as referências com chaves estrangeiras.

## Exclusão e persistência

Uma tag em uso não pode ser excluída. O caso de uso consulta `ITagRepository.isInUse`, e `Tag.ensureCanBeDeleted` aplica a regra. A exceção de domínio resulta em `400` pelo filtro global. A chave estrangeira de `TaskTag` também restringe a exclusão, inclusive em caso de concorrência.

`TagModule` registra `PrismaTagRepository` e exporta a porta para Task; não importa `TaskModule`. Prisma e SQLite persistem as associações na tabela `TaskTag`. Veja [TASK_MODULE_STRUCTURE.md](./TASK_MODULE_STRUCTURE.md) para o fluxo da tarefa e [PRISMA_INTEGRATION.md](./PRISMA_INTEGRATION.md) para o banco.
