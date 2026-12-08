# Módulo Notification

> **Pré-requisito:** este guia assume que existe um mecanismo de domain events (`DomainEvent`, `IEventPublisher` + `NestEventPublisher` via `EventEmitter2`, e `Task` publicando `task.created`/`task.updated`/`task.deleted`). Esse mecanismo foi removido do projeto por decisão de simplificação (ver `docs/TASK_MODULE_STRUCTURE.md`) — hoje `Task` não dispara evento nenhum, e não existe mais `AggregateRoot`, `shared/contracts/task`, nem nenhum listener. Pra seguir este guia, isso precisa ser reconstruído antes.

O que pratica: **comunicação entre módulos via domain event, sem acoplamento direto**. `Notification` nunca importa nada de `application` ou `infrastructure` do módulo Task — só reage a um nome de evento (`task.created`, `task.updated`, `task.deleted`).

## Decisão de design

- `Notification` é um Aggregate Root novo, independente de `Task`. Guarda o que aconteceu (`message`, `occurredAt`), não o objeto `Task` inteiro.
- Quem cria a notificação é um **listener na infra do módulo Notification**, não um use case do módulo Task. O módulo Task não sabe que `Notification` existe — ele só publica `TaskCreatedEvent`/`TaskUpdatedEvent`/`TaskDeletedEvent` (já faz isso hoje). Essa é a prova de que o acoplamento é só pelo nome do evento, não por import direto de use case.
- O listener importa o **tipo** do evento, mas não de dentro do módulo Task — importa de `shared/contracts/task`, um contrato neutro que o próprio módulo Task também usa pra definir seus eventos (ver `docs/TASK_MODULE_STRUCTURE.md`). Isso zera o acoplamento módulo-a-módulo: nenhum import cruza de `modules/notification` pra `modules/task`, nem o contrário.

## Estrutura de arquivos

```
src/modules/notification/
├── notification.module.ts
├── domain/
│   ├── entity/notification.entity.ts
│   └── repository/notification.repository.interface.ts
├── application/
│   └── use-case/get-all-notifications.use-case.ts
└── infrastructure/
    ├── controller/notification.controller.ts
    ├── listener/task-notification.listener.ts
    └── repository/prisma-notification.repository.ts
```

## Passo a passo

### 1. `domain/entity/notification.entity.ts`

```ts
export interface NotificationProps {
    message: string;
}

export class Notification extends AggregateRoot {
    public readonly id: Id;
    public readonly message: string;
    public readonly occurredAt: Date;

    private constructor(id: Id, props: NotificationProps) {
        super();
        this.id = id;
        this.message = props.message;
        this.occurredAt = new Date();
        this.validate();
    }

    static create(id: Id, props: NotificationProps): Notification {
        return new Notification(id, props);
    }

    toJson() {
        return { id: this.id.toValue(), message: this.message, occurredAt: this.occurredAt };
    }

    private validate(): void {
        if (!this.message?.trim()) {
            throw new MissingArgumentException('message');
        }
    }
}
```

### 2. `infrastructure/listener/task-notification.listener.ts`

```ts
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { INotificationRepository } from '../../domain/repository/notification.repository.interface.js';
import { Notification } from '../../domain/entity/notification.entity.js';
import {
    TASK_CREATED_EVENT,
    TaskCreatedContract,
} from '../../../../shared/contracts/task/task-created.contract.js';
import {
    TASK_DELETED_EVENT,
    TaskDeletedContract,
} from '../../../../shared/contracts/task/task-deleted.contract.js';

@Injectable()
export class TaskNotificationListener {
    constructor(private readonly notificationRepository: INotificationRepository) {}

    @OnEvent(TASK_CREATED_EVENT)
    async onTaskCreated(event: TaskCreatedContract): Promise<void> {
        const notification = Notification.create(Id.generate(), {
            message: `Task "${event.task.title}" foi criada`,
        });

        await this.notificationRepository.create(notification);
    }

    @OnEvent(TASK_DELETED_EVENT)
    async onTaskDeleted(event: TaskDeletedContract): Promise<void> {
        const notification = Notification.create(Id.generate(), {
            message: `Task ${event.taskId} foi removida`,
        });

        await this.notificationRepository.create(notification);
    }
}
```

### 3. Resto do módulo

`INotificationRepository`, `PrismaNotificationRepository`, `GetAllNotificationsUseCase`, `NotificationController` (só `GET /notification`) e `notification.module.ts` seguem o mesmo padrão de `Task`.

### 4. Registro

`NotificationModule` entra em `app.module.ts` junto com `TaskModule`. Precisa do `EventEmitterModule.forRoot()` registrado globalmente (ver pré-requisito no topo) pra o listener funcionar — fora isso, nenhuma mudança no módulo Task, sem import cruzado entre os dois módulos além do tipo do evento.
