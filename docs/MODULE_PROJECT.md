# Módulo Project

Project e Task são agregados independentes, ligados por `Task.projectId`. Cada um tem entidade, repositório e rotas próprios; o domínio de um módulo não importa o domínio ou a infraestrutura do outro.

## Estado implementado

Project disponibiliza `POST /project`, `GET /project`, `GET /project/:id`, `PATCH /project/:id` e `DELETE /project/:id`. A entidade possui `name`, `description` e `maxTasks`; o valor padrão de `maxTasks` na criação é 20. O módulo registra `PrismaProjectRepository`, que converte registros pela classe `ProjectMapper`. A referência de estrutura e CRUD para novos módulos está em [AGENTS.md](../AGENTS.md).

## Decisões e pendências

`maxTasks` é um inteiro positivo definido na criação e não pode ser alterado. Na criação ou transferência de uma tarefa, o repositório consulta o projeto e a quantidade de tarefas dentro da transação e aplica a regra de capacidade da entidade `Project`. O SQLite impede que gravações concorrentes ultrapassem o limite. O comportamento de exclusão de projeto com tarefas associadas ainda precisa de uma decisão explícita.

Uma regra futura que envolva ambos os agregados deve manter a independência dos domínios: o caso de uso pode orquestrar portas de domínio e delegar invariantes a objetos de domínio apropriados, sem importar infraestrutura de outro módulo. Uma contagem seguida de criação também precisa de uma estratégia de consistência em operações concorrentes.

O DTO de atualização rejeita `maxTasks`; nome e descrição omitidos permanecem inalterados.
