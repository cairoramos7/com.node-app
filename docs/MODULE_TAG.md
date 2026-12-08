# Módulo Tag

## Decisão de domínio

Tag tem identidade e ciclo de vida próprios: possui ID, nome, cor, repositório e rotas próprias. Task referencia tags por IDs, sem importar a entidade Tag em seu domínio. Isso permite renomear uma tag e refletir o nome atualizado nas consultas que resolvem suas referências.

## Escopo esperado

Seguir o CRUD descrito em [AGENTS.md](../AGENTS.md): criar, listar, buscar por ID, atualizar e excluir tags, com validação, casos de uso, repositório e serialização coerentes. Definir explicitamente quais campos podem ser atualizados.

A associação verifica se tarefa e tag existem, evita duplicatas e permite desassociação por `DELETE /task/:id/tags/:tagId` (204, inclusive quando o vínculo já não existe; 404 se a tarefa ou a tag não existir). `GET /task/:id/tags` resolve as referências fora da entidade Task. Documentar as rotas e os resultados, inclusive referências inexistentes e exclusão de entidades associadas.

## Exclusão

`DELETE /tag/:id` deve retornar `204` para uma tag sem tarefas associadas. Uma tag em uso não pode ser excluída: o caso de uso consulta o uso pela porta `ITagRepository` e a entidade Tag aplica a regra, lançando uma exceção de domínio (traduzida para `400`). Um ID válido sem tag retorna `404`; IDs inválidos seguem a validação de `Id`.

Prisma 7 e SQLite armazenam as associações na tabela `TaskTag`, cuja chave estrangeira restringe a exclusão de tags em uso, inclusive em operações concorrentes. O repositório Prisma de Task preserva os IDs associados em transação. Os repositórios em memória continuam disponíveis para testes.

## Estado atual e pendências

A implementação oferece criação, listagem, busca por ID, atualização de nome e cor e exclusão de tags, além de associação, desassociação e consulta de tags por tarefa. No PATCH, campos omitidos permanecem inalterados; `null` e strings vazias são inválidos.

Tag e Task usam repositórios Prisma. O schema está em `prisma/schema.prisma`; a migração inicial cria as tabelas no banco SQLite.
