# Documentação dos módulos

Os guias abaixo distinguem o código executável das propostas de exercícios. [AGENTS.md](../AGENTS.md) define as regras do projeto; quando um exemplo ou uma proposta não responder a uma questão, consulte o código e registre a decisão antes de implementar.

## Implementados

| Guia                               | Conteúdo                                          |
| ---------------------------------- | ------------------------------------------------- |
| [Task](./TASK_MODULE_STRUCTURE.md) | Estrutura, CRUD, relações com Project e Tag.      |
| [Project](./MODULE_PROJECT.md)     | CRUD, capacidade e relação com tarefas.           |
| [Tag](./MODULE_TAG.md)             | CRUD, associação com tarefas e regra de exclusão. |
| [Prisma](./PRISMA_INTEGRATION.md)  | SQLite, schema, migrações e client gerado.        |

## Propostas de exercício

| Guia                                     | Tema                                          | Estado                                                             |
| ---------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------ |
| [User](./MODULE_USER.md)                 | Agregado de usuário e responsável por tarefa. | Não implementado.                                                  |
| [Comment](./MODULE_COMMENT.md)           | Entidade filha dentro de Task.                | Não implementado.                                                  |
| [Mail](./MODULE_MAIL.md)                 | Porta e adapter para envio de e-mail.         | Não implementado; eventos são opcionais e ainda não existem.       |
| [Notification](./MODULE_NOTIFICATION.md) | Notificações e comunicação por eventos.       | Não implementado; depende de decisões e infraestrutura de eventos. |

O projeto não possui atualmente uma classe-base de agregado nem mecanismo de eventos de domínio. Uma entidade pode ser raiz de agregado por sua responsabilidade e suas regras, sem herdar de uma classe específica.
