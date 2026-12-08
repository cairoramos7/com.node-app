# Módulo Mail

> **Proposta de exercício — não implementado.** Não existem `MailModule`, `IMailSender`, listeners de e-mail ou mecanismo de eventos de domínio no projeto atual. Task não publica eventos.

## Objetivo

Praticar uma porta de envio de e-mail e suas implementações. Enviar uma mensagem é uma capacidade de infraestrutura: o domínio ou a aplicação podem depender de uma abstração, enquanto o adapter conhece o provedor escolhido.

Uma possível porta, caso a capacidade seja compartilhada entre módulos, é:

```ts
export abstract class IMailSender {
    abstract send(to: string, subject: string, body: string): Promise<void>;
}
```

A posição da porta deve acompanhar seu uso: em `shared/domain` se for realmente compartilhada, ou no domínio do módulo responsável se for específica dele. O adapter fica em `infrastructure` e implementa a porta; a composição Nest registra a classe concreta usando a própria classe abstrata como token.

## Exercício proposto

1. Definir o caso de uso para envio e o destinatário; não presumir que os dados atuais de Task incluam e-mail.
2. Criar a porta e um adapter didático que registre a intenção de envio no logger, sem enviar mensagens externas.
3. Registrar o provider no módulo apropriado e testar o caso de uso por meio da porta. Imports entre diretórios usam `@/...`, sem extensão.
4. Se a intenção for reagir à criação ou exclusão de tarefas, primeiro definir e implementar o mecanismo de eventos, seus contratos e a forma de publicação. `Task` não emite `task.created` ou `task.deleted` hoje.
5. Para integrar um provedor real, tratar falhas, repetição e idempotência de acordo com a necessidade. Se a entrega precisar sobreviver a falhas entre a persistência e a publicação, avaliar uma estratégia transacional apropriada.

Esse exercício não exige criar uma entidade ou um repositório para e-mail. Uma integração futura com Notification pode compartilhar contratos de eventos, mas não deve importar diretamente a infraestrutura de outro módulo.
