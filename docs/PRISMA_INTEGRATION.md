# Persistência com Prisma ORM 7

> **Estado: implementado.** Project, Task e Tag usam Prisma Client com SQLite. O domínio não importa o Prisma; os repositórios concretos e mappers ficam na infraestrutura de cada módulo.

## Componentes

- `prisma/schema.prisma` descreve os modelos `Project`, `Task`, `Tag` e `TaskTag`.
- `prisma/migrations/` contém a migração inicial e as futuras alterações de schema.
- `src/shared/infrastructure/database` oferece o `PrismaService` global, usando `@prisma/adapter-better-sqlite3`.
- `src/generated/prisma` contém o client gerado. O diretório é ignorado pelo Git e seus arquivos não devem ser editados manualmente.

## Inicialização local

A URL padrão é `file:./prisma7.db`; `PRISMA_DATABASE_URL` permite selecionar outro arquivo SQLite. O banco anterior `app.db` não é importado automaticamente.

Para inicializar o banco padrão em um checkout novo:

```bash
pnpm install
node -e "require('node:fs').closeSync(require('node:fs').openSync('prisma7.db', 'a'))"
pnpm db:migrate
pnpm db:generate
```

O comando de criação abre o arquivo em modo de acréscimo e não apaga seu conteúdo se ele já existir. Para uma URL diferente, crie o arquivo correspondente antes de aplicar a migração. Build, testes e scripts de desenvolvimento regeneram o client; depois de alterar o schema, gere novamente antes de executar o TypeScript diretamente.

Para registrar uma mudança de schema, edite `schema.prisma`, crie uma migração com `pnpm exec prisma migrate dev --name <nome>` e execute `pnpm db:generate`. Para aplicar migrações já existentes, use `pnpm db:migrate`.

## Integridade e transações

Task e suas associações são gravadas em transação. A verificação da capacidade do projeto ocorre nesse fluxo; a chave estrangeira de `TaskTag` restringe a exclusão de uma tag em uso. A regra de negócio permanece na entidade, enquanto o banco protege a integridade das referências. Para as limitações da exclusão de Project e de concorrência, veja [MODULE_PROJECT.md](./MODULE_PROJECT.md).

Os testes de integração e de ponta a ponta criam arquivos SQLite temporários e aplicam as migrações, sem usar o banco local da aplicação. A imagem Docker inclui um banco inicializado; o Compose monta um volume em `/app/data` para persistir o arquivo do container.
