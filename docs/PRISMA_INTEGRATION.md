# Persistência com Prisma ORM 7

O schema está em `prisma/schema.prisma` e a migração inicial em `prisma/migrations`. Os repositórios de Project, Task e Tag implementam as portas de domínio usando Prisma Client. As entidades de domínio não dependem do Prisma; os mappers ficam na infraestrutura de cada módulo.

O módulo global em `src/shared/infrastructure/database` oferece o `PrismaService`, configurado com `@prisma/adapter-better-sqlite3`. A URL padrão é `file:./prisma7.db`; use `PRISMA_DATABASE_URL` para alterá-la. O banco anterior `app.db` não é importado automaticamente.

Para iniciar um banco novo, crie o arquivo SQLite vazio, execute `pnpm db:migrate` e `pnpm db:generate`. O client é gerado em `src/generated/prisma`, diretório ignorado pelo Git; não edite esses arquivos. O build e os testes executam a geração automaticamente. Ao alterar o schema, crie uma migração com `pnpm exec prisma migrate dev --name <nome>` e gere o client novamente.

A gravação de tarefas e associações usa transação. O projeto verifica a capacidade no mesmo fluxo, e a chave estrangeira restringe a exclusão de uma tag em uso. As regras de domínio continuam nas entidades.
