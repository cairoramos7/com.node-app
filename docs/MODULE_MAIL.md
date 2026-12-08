# Módulo Mail

> **Pré-requisito:** este guia assume que existe um mecanismo de domain events (uma interface `DomainEvent`, uma porta `IEventPublisher` com um adapter via `EventEmitter2`, e `Task` publicando `task.created`/`task.updated`/`task.deleted`). Esse mecanismo foi removido do projeto por decisão de simplificação (ver `docs/TASK_MODULE_STRUCTURE.md`) — hoje `Task` não dispara evento nenhum. Pra seguir este guia, ele precisa ser reconstruído antes: a versão anterior tinha `DomainEvent`/`IEventPublisher` em `shared/domain/event`, `NestEventPublisher` em `shared/infrastructure/event`, e os contratos (`TaskCreatedContract`, etc.) em `shared/contracts/task`.

O que pratica: mesma ideia do `Notification` (reagir a evento sem acoplamento direto), mas a reação aqui é um **efeito colateral externo** (enviar e-mail), não persistência. Por isso o formato é diferente: não é um aggregate root, é uma **porta + adapter**, igual o `IEventPublisher` seria.

Dispara em `task.created` e `task.deleted` — os dois eventos que a `Task` emitiria (ver pré-requisito acima), sem precisar mudar nada no módulo Task.

## Decisão de design

- A capacidade "enviar e-mail" não tem identidade nem estado — é um serviço, não uma entidade. Por isso vira uma porta (`IMailSender`) em `shared/domain`, do mesmo jeito que `IEventPublisher`. Não faz sentido um `IMailRepository`, porque não existe "o email X" para buscar depois.
- A porta fica em `shared/domain/mail`, não dentro de `modules/mail/domain`, porque qualquer módulo futuro pode querer mandar email (não é exclusivo de reagir a `Task`). Quem é exclusivo de `Task` é o **listener**, que mora no módulo `mail`.
- O adapter de dev é um `ConsoleMailSender` — só loga o que mandaria, sem precisar de SMTP de verdade pra estudar o padrão. Trocar por um `NodemailerMailSender` depois é só mudar o binding, igual fizemos com `NestEventPublisher`/`IEventPublisher`.

## Estrutura de arquivos

```
src/shared/
├── domain/mail/
│   └── mail-sender.interface.ts
└── infrastructure/mail/
    └── console-mail-sender.ts

src/modules/mail/
├── mail.module.ts
└── infrastructure/
    └── listener/task-mail.listener.ts
```

## Passo a passo

### 1. `shared/domain/mail/mail-sender.interface.ts`

```ts
export abstract class IMailSender {
    abstract send(to: string, subject: string, body: string): Promise<void>;
}
```

### 2. `shared/infrastructure/mail/console-mail-sender.ts`

```ts
import { Injectable, Logger } from '@nestjs/common';
import { IMailSender } from '../../domain/mail/mail-sender.interface.js';

@Injectable()
export class ConsoleMailSender implements IMailSender {
    private readonly logger = new Logger(ConsoleMailSender.name);

    async send(to: string, subject: string, body: string): Promise<void> {
        this.logger.log(`E-mail para ${to} — ${subject}\n${body}`);
    }
}
```

### 3. Registrar num módulo global (`shared.module.ts`)

Mesmo lugar onde `IEventPublisher` seria registrado, reconstruindo o pré-requisito (`src/shared/shared.module.ts`, com `@Global()`):

```ts
@Global()
@Module({
    providers: [
        { provide: IEventPublisher, useClass: NestEventPublisher },
        { provide: IMailSender, useClass: ConsoleMailSender },
    ],
    exports: [IEventPublisher, IMailSender],
})
export class SharedModule {}
```

Como é `@Global()`, qualquer módulo injeta `IMailSender` sem precisar importar nada — nem o `SharedModule` de novo.

### 4. `modules/mail/infrastructure/listener/task-mail.listener.ts`

O listener não importa nada de `modules/task`. Importa só os contratos neutros em `shared/contracts/task` — a mesma coisa que o módulo Task importa pra definir seus próprios eventos (ver `docs/TASK_MODULE_STRUCTURE.md`, seção "Domain Event"). Nenhum módulo importa de dentro do outro.

```ts
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { IMailSender } from '../../../../shared/domain/mail/mail-sender.interface.js';
import {
    TASK_CREATED_EVENT,
    TaskCreatedContract,
} from '../../../../shared/contracts/task/task-created.contract.js';
import {
    TASK_DELETED_EVENT,
    TaskDeletedContract,
} from '../../../../shared/contracts/task/task-deleted.contract.js';

@Injectable()
export class TaskMailListener {
    constructor(private readonly mailSender: IMailSender) {}

    @OnEvent(TASK_CREATED_EVENT)
    async onTaskCreated(event: TaskCreatedContract): Promise<void> {
        await this.mailSender.send(
            'team@example.com',
            'Nova task criada',
            `A task "${event.task.title}" foi criada.`
        );
    }

    @OnEvent(TASK_DELETED_EVENT)
    async onTaskDeleted(event: TaskDeletedContract): Promise<void> {
        await this.mailSender.send(
            'team@example.com',
            'Task removida',
            `A task ${event.taskId} foi removida.`
        );
    }
}
```

### 5. `mail.module.ts`

```ts
import { Module } from '@nestjs/common';
import { TaskMailListener } from './infrastructure/listener/task-mail.listener.js';

@Module({
    providers: [TaskMailListener],
})
export class MailModule {}
```

Não precisa `controllers`, não precisa `repository` — esse módulo não tem estado, só reage. Registra em `app.module.ts`, junto com `TaskModule` e `NotificationModule`.

## Por que não é um use case do módulo Task

Dá pra imaginar um atalho: `CreateTaskUseCase` chamando `this.mailSender.send(...)` direto, depois de salvar a task. Funciona, mas o módulo Task passaria a saber que "ao criar uma task, alguém manda email" — uma regra que não é dele, é de quem decidiu notificar por email. Com o listener, `CreateTaskUseCase` continua sem saber que `MailModule` existe; se você desativar o `MailModule` inteiro, o módulo Task nem percebe.

## Se quiser ir além (opcional)

Trocar `ConsoleMailSender` por um envio de verdade com `nodemailer` ou um serviço como Resend/SendGrid — é só uma nova implementação de `IMailSender` e trocar o binding no `SharedModule`, igual a troca do `InMemoryTaskRepository` por `PrismaTaskRepository` (`docs/PRISMA_INTEGRATION.md`).
