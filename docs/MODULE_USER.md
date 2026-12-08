# Módulo User

O que pratica: **relação entre agregados diferentes**. `User` e `Task` são agregados distintos — um nunca carrega o objeto completo do outro, só a referência pelo `Id`.

## Decisão de design

- `User` é um Aggregate Root próprio, com seu `IUserRepository`, igual `Task` tem `ITaskRepository`. Não é um VO nem uma entidade filha de `Task`.
- `Task` passa a ter `ownerId: Id` (referência), **nunca** `owner: User` (objeto). Essa é a regra de agregado em DDD: um aggregate root só referencia outro pelo id. Se `Task` carregasse o `User` inteiro, qualquer mudança em `User` teria que necessariamente recarregar e re-persistir `Task` também — os dois agregados ficariam acoplados na persistência.
- Quem busca o `User` dono de uma `Task`, quando precisar, faz duas chamadas de repositório separadas (`taskRepository.findById` + depois `userRepository.findById(task.ownerId)`), não um join automático escondido dentro do domain.
- Criar um Value Object `Email` (igual `Id`/`DateVO`): valida formato, imutável, lança `InvalidException` se inválido.

## O que muda em `Task`

`TaskProps`/`CreateTaskProps` (`domain/entity/task.entity.ts`) ganham `ownerId: Id`. É a única mudança no módulo Task — só um campo novo, nenhum método existente muda de assinatura.

## Estrutura de arquivos

```
src/modules/user/
├── user.module.ts
├── domain/
│   ├── entity/
│   │   └── user.entity.ts
│   └── repository/
│       └── user.repository.interface.ts
├── application/
│   ├── dto/
│   │   └── create-user.dto.ts
│   └── use-case/
│       ├── create-user.use-case.ts
│       └── get-user-by-id.use-case.ts
└── infrastructure/
    ├── controller/
    │   └── user.controller.ts
    └── repository/
        └── prisma-user.repository.ts

src/shared/domain/value-object/
└── email.vo.ts
```

## Passo a passo

### 1. `shared/domain/value-object/email.vo.ts`

```ts
import { InvalidException } from '../exception/invalid.exception.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email {
    private constructor(private readonly value: string) {}

    static from(value: string): Email {
        if (!EMAIL_REGEX.test(value)) {
            throw new InvalidException('Invalid email');
        }

        return new Email(value);
    }

    equals(other: Email): boolean {
        return this.value === other.value;
    }

    toValue(): string {
        return this.value;
    }
}
```

### 2. `domain/entity/user.entity.ts`

Mesmo esqueleto de `Task`: construtor privado, `validate()` no construtor, `toJson()` devolve primitivos.

```ts
import { MissingArgumentException } from '../../../../shared/domain/exception/missing-argument.exception.js';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { Email } from '../../../../shared/domain/value-object/email.vo.js';
import { AggregateRoot } from '../../../../shared/domain/aggregate-root.js';

export interface UserProps {
    name: string;
    email: Email;
}

export interface CreateUserProps {
    name: string;
    email: string;
}

export interface UserJson {
    id: string;
    name: string;
    email: string;
}

export class User extends AggregateRoot {
    public readonly id: Id;
    public name: string;
    public readonly email: Email;

    private constructor(id: Id, props: UserProps) {
        super();

        this.id = id;
        this.name = props.name;
        this.email = props.email;

        this.validate();
    }

    static create(id: Id, props: CreateUserProps): User {
        return new User(id, {
            name: props.name,
            email: Email.from(props.email),
        });
    }

    toJson(): UserJson {
        return {
            id: this.id.toValue(),
            name: this.name,
            email: this.email.toValue(),
        };
    }

    private validate(): void {
        if (!this.name?.trim()) {
            throw new MissingArgumentException('name');
        }
    }
}
```

Se quiser praticar domain event aqui também, `User.create` pode registrar um `UserCreatedEvent`, igual `Task.create` faz — opcional, não é o foco deste módulo.

### 3. `domain/repository/user.repository.interface.ts`

```ts
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { User } from '../entity/user.entity.js';

export abstract class IUserRepository {
    abstract findById(id: Id): Promise<User | null>;
    abstract create(user: User): Promise<User>;
}
```

### 4. `application/dto/create-user.dto.ts`

```ts
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class CreateUserDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsEmail()
    email: string;
}
```

### 5. Use cases

```ts
// create-user.use-case.ts
import { Injectable } from '@nestjs/common';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { IUserRepository } from '../../domain/repository/user.repository.interface.js';
import { User } from '../../domain/entity/user.entity.js';
import { CreateUserDto } from '../dto/create-user.dto.js';

@Injectable()
export class CreateUserUseCase {
    constructor(private readonly userRepository: IUserRepository) {}

    async execute(dto: CreateUserDto) {
        const user = User.create(Id.generate(), dto);

        return this.userRepository.create(user);
    }
}
```

```ts
// get-user-by-id.use-case.ts — mesmo padrão de GetTaskByIdUseCase
import { Injectable, NotFoundException } from '@nestjs/common';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { IUserRepository } from '../../domain/repository/user.repository.interface.js';

@Injectable()
export class GetUserByIdUseCase {
    constructor(private readonly userRepository: IUserRepository) {}

    async execute(id: string) {
        const user = await this.userRepository.findById(Id.from(id));

        if (!user) {
            throw new NotFoundException('User not found');
        }

        return user;
    }
}
```

### 6. `infrastructure/repository/prisma-user.repository.ts`

Implemente `IUserRepository` com Prisma, usando um mapper para converter entre os dados persistidos e a entidade `User`; siga o padrão de `PrismaTaskRepository`.

### 7. `infrastructure/controller/user.controller.ts`

Igual `TaskController`: injeta os use cases, devolve `user.toJson()`.

### 8. `user.module.ts`

```ts
@Module({
    controllers: [UserController],
    providers: [
        CreateUserUseCase,
        GetUserByIdUseCase,
        { provide: IUserRepository, useClass: PrismaUserRepository },
    ],
})
export class UserModule {}
```

Registrar em `app.module.ts`, junto com `TaskModule`.

## Exercício depois de implementar

Crie um endpoint ou use case que, dado um `taskId`, devolva a task junto com o nome do dono (`{ task, owner }`). Resista à tentação de fazer `taskRepository` devolver isso direto — a composição é responsabilidade do use case (ou de um use case novo, tipo `GetTaskWithOwnerUseCase`), que chama os dois repositórios e junta o resultado. Isso é o que mantém `Task` e `User` como agregados realmente independentes.
