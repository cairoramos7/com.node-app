# Módulo User

> **Proposta de exercício — não implementado.** Atualmente não existem `User`, `Email`, `ownerId` em Task nem endpoints de usuário. Este guia descreve uma possibilidade de modelagem, não o comportamento atual da API.

## Objetivo

Praticar a relação entre agregados com ciclos de vida independentes. `User` teria identidade e repositório próprios; `Task` armazenaria apenas o ID do responsável, sem importar a entidade `User` no domínio. A resposta que combina dados de usuário e tarefa seria montada fora da entidade.

## Decisões de domínio a tomar

- Definir os campos de User, as alterações permitidas e o comportamento para e-mails duplicados.
- Decidir se uma tarefa pode existir sem responsável e o significado de `null` ou campo omitido em uma atualização.
- Decidir o que acontece com tarefas quando um usuário é excluído: bloquear a exclusão, remover a referência ou adotar outra regra explícita.
- Caso o e-mail seja usado como value object, definir validação, normalização e igualdade. Uma verificação simples de formato não garante a existência da caixa postal.

## Implementação sugerida

1. Criar a entidade `User` e a porta abstrata `IUserRepository` em `src/modules/user/domain/`. Usar os padrões de construção, validação e serialização definidos em [AGENTS.md](../AGENTS.md). Não há classe-base obrigatória para agregados no projeto.
2. Criar DTOs e casos de uso de criação, listagem, busca por ID, atualização e exclusão em `application/`, seguindo o CRUD padrão. Se uma operação não fizer sentido para o domínio, registrar a decisão.
3. Adicionar `ownerId` a Task somente depois de definir sua obrigatoriedade e as regras de atribuição. O caso de uso pode consultar a porta de User para verificar a existência; o domínio de Task continua sem importar outro módulo.
4. Atualizar `prisma/schema.prisma`, criar uma migração, gerar o client e implementar mapper e `PrismaUserRepository` na infraestrutura. Se Task guardar `ownerId`, atualizar também seus DTOs, mapper, repositório e respostas.
5. Registrar os providers e controller em `UserModule`; controllers devolvem `toJson()` e entradas inválidas são tratadas pelos DTOs e pelo domínio.

Use imports `@/...`, sem extensão, para arquivos de outros diretórios. O projeto não possui infraestrutura de eventos de domínio; não presumir que User ou Task os publique.

## Verificação do exercício

Testar CRUD, validação e serialização de User; atribuição de responsável existente e inexistente; atualização e remoção de referência; exclusão de usuário conforme a regra escolhida; e persistência após recarregar entidades. Um endpoint que retorna tarefa com dados do responsável é opcional e deve compor as respostas na aplicação, sem carregar repositórios dentro das entidades.
