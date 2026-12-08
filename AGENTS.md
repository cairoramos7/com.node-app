# AGENTS.md

Regras para agentes e colaboradores deste repositório. Este arquivo define o padrão obrigatório; os guias em `docs/MODULE_*.md` registram decisões e pendências específicas. Quando um exemplo antigo divergir destas regras, siga este arquivo e atualize a documentação pertinente.

## Arquitetura

Organize cada módulo NestJS em `src/modules/<name>/`:

```text
domain/            # entidades, value objects, exceções e portas de repositório
application/       # DTOs e casos de uso
infrastructure/    # controllers, mappers e implementações de repositório
<name>.module.ts   # composição e injeção de dependências do Nest
```

`src/shared/domain` contém conceitos de domínio compartilhados; `src/shared/infrastructure`, integrações e infraestrutura comuns.

- `domain` pode depender do próprio domínio e de `shared/domain`; não importa Nest, HTTP, banco, application, infrastructure ou outro módulo.
- `application` orquestra o próprio domínio e, quando necessário, portas do domínio de outros módulos; não importa infrastructure. O padrão atual usa `@Injectable()` e `NotFoundException` do Nest nos casos de uso, e `class-validator` nos DTOs.
- `infrastructure` implementa as portas e conecta domínio e aplicação ao Nest, HTTP e banco. Um módulo nunca acessa diretamente a infrastructure de outro; compartilhe portas de domínio exportadas pelo módulo provedor.
- A composição Nest registra cada controller, caso de uso e implementação concreta; exporta apenas o necessário para outros módulos.

## Contrato de módulos e API

- Ao implementar um módulo que gerencia um recurso, use os módulos Task e Project como referência e cubra por padrão o CRUD completo: criar, listar, buscar por ID, atualizar e excluir, com DTOs, casos de uso, portas, implementação, controller e registro no módulo. Se a solicitação ou as regras de negócio limitarem o escopo, documente a exceção e não apresente uma implementação parcial como completa.
- Siga as rotas existentes: `POST /<recurso>`, `GET /<recurso>`, `GET /<recurso>/:id`, `PATCH /<recurso>/:id` e `DELETE /<recurso>/:id`; exclusão bem-sucedida retorna `204`. Adicione operações de associação quando necessárias, com regras e comportamento documentados.
- Ao buscar, atualizar ou excluir um ID inexistente, retorne `404` pelo caso de uso; IDs inválidos seguem a validação de `Id`. Listagem vazia retorna `[]`.
- DTOs de criação e atualização devem refletir os campos realmente aceitos. Não aceite campos que a entidade ignora. Defina explicitamente o significado de campos omitidos e de `null` em atualizações e relações.
- Verifique o ciclo de vida das associações: existência dos recursos, duplicatas, remoção, referências após exclusão e respostas. Não presuma cascata sem uma decisão documentada.

## Convenções

- **Arquivos e imports:** use kebab-case e o alias `@/...`, sem extensão. Import no mesmo diretório pode ser relativo, sem extensão; imports com `../` usam alias. O build usa Nest CLI com rspack e `moduleResolution: "bundler"`.
- **Entidade:** construtor privado, criação por `Entity.create(id, props)` e validação no construtor. Use `restore` para reconstruir estado persistido quando criação tiver valores padrão. Métodos que alteram estado aplicam as mudanças e chamam `validate()` ao final; uma falha deve preservar o estado válido anterior, inclusive em repositórios em memória que armazenam referências.
- **Repositório:** porta em `domain/repository` como `abstract class`, usada como token Nest, sem `Symbol` nem `@Inject`. Escritas `create` e `update` recebem e devolvem entidades, nunca DTOs nem `id` separado de dados. Consultas por ID e exclusão podem receber `Id`, como em Task e Project. Os contratos dos repositórios em memória e persistentes devem ser equivalentes.
- **DTO:** fica em `application/dto` e usa `class-validator`; não entra no domínio nem no repositório. A validação de entrada não substitui os invariantes da entidade.
- **Exceções de domínio:** estendem `DomainException` de `shared/domain/exception`; nunca use `Error` puro nem exceções HTTP no domínio. `AllExceptionsFilter` traduz as exceções para HTTP.
- **Controller:** recebe e valida entrada, chama casos de uso e serializa entidades com `toJson()`. Não devolva entidades ou value objects diretamente nem coloque regras de negócio no controller ou no caso de uso.
- **Arrow functions:** sempre use corpo em bloco com `return`, sem retorno implícito.

## Persistência e integração

- Confirme qual implementação está registrada no módulo. Atualmente Project, Task e Tag usam Prisma ORM 7 com SQLite. Repositórios em memória perdem dados ao reiniciar.
- Não considere um recurso persistido apenas porque existe em uma entidade: confira `prisma/schema.prisma`, migrações, mappers e operações de leitura/escrita, incluindo associações e reconstrução completa do estado. Registre alterações de schema em migrações Prisma, gere novamente o client e teste-as. Nunca edite o client gerado manualmente.
- Ao alterar uma entidade ou associação, mantenha coerentes DTOs, casos de uso, serialização, todas as implementações de repositório relevantes e consumidores. Documente limitações reais e não oculte perda de dados em adaptadores alternativos.

## Documentação e verificação

- Atualize `README.md` quando endpoints, execução ou persistência mudarem; mantenha `docs/TASK_MODULE_STRUCTURE.md` e o guia do módulo pertinente alinhados ao código. Diferencie decisões, estado implementado e trabalho futuro.
- Coloque testes unitários junto aos arquivos correspondentes em `src/`, testes de integração em `test/integration/` e testes HTTP de ponta a ponta em `test/e2e/` com sufixo `.e2e-spec.ts`.
- Teste comportamentos relevantes: operações CRUD, validação e erros, serialização e associações, incluindo persistência/restore quando aplicável. Prefira testes que verifiquem comportamento observável e falhas a testes que só reproduzem a implementação.
- Após qualquer mudança, execute `npx prettier --write <arquivos alterados>` e `npx tsc --noEmit -p .`; rode os testes pertinentes e o build quando a mudança os afetar. Informe verificações que não puder executar.
