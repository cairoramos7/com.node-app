# Módulo Notification

> **Proposta de exercício — não implementado.** Não existem `NotificationModule`, entidade Notification, listeners ou mecanismo de eventos de domínio no projeto atual. Task não publica eventos.

## Objetivo

Praticar comunicação entre módulos e persistência de notificações. Uma possibilidade é modelar Notification como agregado independente, com identidade, mensagem e data de ocorrência. Um listener na infraestrutura poderia reagir a eventos de Task e criar notificações por meio de uma porta de repositório.

## Pré-requisitos e decisões

- Definir e implementar os eventos e seus contratos antes de criar listeners. Nomes como `task.created` e `task.deleted` são apenas candidatos; não estão publicados hoje.
- Definir quando o evento é publicado, quais dados são necessários e como lidar com falha entre a gravação da tarefa e a publicação.
- Definir destinatário, leitura, exclusão, retenção e eventuais notificações duplicadas. Não há requisitos suficientes no código atual para escolher essas regras.
- Manter o domínio de Notification independente de Task e de framework; compartilhar contratos apenas quando forem necessários para a integração.

## Implementação sugerida

1. Criar a entidade e a porta abstrata do repositório no domínio. A entidade pode ser raiz de agregado sem herdar de uma classe-base inexistente.
2. Criar os DTOs e casos de uso para as operações escolhidas. Para um recurso gerenciável, seguir o CRUD padrão do [AGENTS.md](../AGENTS.md); se for apenas leitura, documentar o motivo e o escopo.
3. Adicionar modelo e migração Prisma, mapper e repositório concreto. Registrar os providers e o controller no módulo.
4. Depois de existir publicação de eventos, implementar o listener na infraestrutura e registrar o mecanismo escolhido na composição Nest. Não importar diretamente a infraestrutura de Task.
5. Testar persistência, validação, comportamento de duplicatas, falhas e serialização. Se houver reprocessamento de eventos, testar idempotência conforme a estratégia adotada.

Os imports entre diretórios devem usar `@/...`, sem extensão. Para envio de e-mail como efeito externo, veja [MODULE_MAIL.md](./MODULE_MAIL.md); esse é um exercício separado.
