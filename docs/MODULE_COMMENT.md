# Comment dentro de Task

> **Proposta de exercício — não implementado.** Atualmente Task não possui comentários nem endpoints para eles.

## Objetivo e fronteira proposta

Praticar uma entidade com identidade própria dentro de um agregado. Neste exercício, `Comment` pertenceria a `Task`: não teria repositório independente e seria criado ou removido por métodos de Task. Seu ciclo de vida terminaria com o da tarefa.

Essa é uma escolha de modelagem para o exercício. Ela torna Task responsável pelas regras que precisam permanecer consistentes junto com seus comentários. Se futuramente os comentários tiverem ciclo de vida ou escala independentes, essa fronteira deve ser reavaliada.

## Implementação sugerida

1. Criar `Comment` em `src/modules/task/domain/entity/` com ID, texto e, se necessário, ID de autor. Definir validações no domínio, construtor privado, factory e `toJson()`. Uma referência de autor não deve importar a entidade User no domínio de Task.
2. Adicionar a coleção à entidade Task, incluindo sua reconstrução em `restore`. Métodos como `addComment` e `removeComment` devem validar o estado após a alteração e preservá-lo se a validação falhar. Definir o comportamento para ID inexistente e duplicado.
3. Criar DTOs e casos de uso em `application/`, além das rotas de inclusão e remoção no controller de Task. O caso de uso busca a tarefa, invoca seu método e persiste a entidade; não precisa existir um `CommentModule` separado.
4. Atualizar o schema Prisma e criar uma migração para a tabela `Comment`, com referência à tarefa. Atualizar o mapper e o repositório para reconstruir e gravar os comentários junto com Task em uma transação. Definir a exclusão das linhas ao excluir a tarefa.
5. Atualizar `TaskJson` e as respostas apenas conforme o contrato de API escolhido; documentar quais rotas retornam comentários.

Não existe classe-base `AggregateRoot` nem publicação de eventos no código atual. O exercício não precisa adicioná-las. Se eventos forem introduzidos depois, a decisão e a infraestrutura devem ser tratadas separadamente.

## Verificação do exercício

Testar texto inválido, inclusão e remoção, comentários inexistentes, preservação do estado em caso de falha, reconstrução após leitura do banco e exclusão de uma tarefa com comentários. Verificar também se uma falha na gravação desfaz a transação inteira.
