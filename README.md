# OrganizaMEI

Painel para pequenos prestadores organizarem clientes, serviços, prazos e pagamentos.
Projeto de PI: Programação Web, PUC-Campinas, 2026.

**Grupo:** Henry Demetrio (RA 22010597) e Filipe Asaph Mendonça Ferreira (RA 22010332).

## Executar

Requer Node.js 24 ou mais recente. No terminal, na pasta do projeto:

```sh
npm ci
npm run demo
npm start
```

Abra http://127.0.0.1:8000/login.html e mantenha o terminal aberto.
No Windows, iniciar.bat realiza a preparação. Ao baixar do GitHub, as dependências
precisam ser instaladas; o ZIP de demonstração entregue separadamente já as inclui.

Conta fictícia: **grupo@organizamei.local** / **Organiza2026!**.
Também é possível criar outra conta. Não use dados pessoais reais na demonstração.

Se a porta 8000 estiver ocupada, no CMD:

```bat
set PORT=8001
npm start
```

Acesse http://127.0.0.1:8001/login.html. O iniciar.bat define novamente a porta 8000.
Use o mesmo host e porta ao entrar e consultar a API, sem alternar localhost e 127.0.0.1.

## Funcionalidades

- Cadastro, consulta, edição e exclusão de clientes e serviços.
- Endereço do cliente e local do serviço separados.
- Situação e pagamento independentes; resumo, busca, filtros e destaque de atraso.
- Valores no formato brasileiro e descrição de até 1.000 caracteres com contador.
- Quantidade, unidade, material, tipo e preço unitário opcionais; cálculo do total.
- Verificação de cadastros repetidos, respeitando a conta e as diferenças dos dados.
- Cartões no celular e tabela no computador.
- Contas separadas por usuário; sessão em cookie HttpOnly.

## Arquitetura e código

HTML/CSS/JavaScript nas telas; Node.js e Express na API; SQLite no banco.
O mesmo servidor entrega as páginas e a API.

| Arquivo ou pasta | Função |
| --- | --- |
| public/ | Telas, estilos e comportamento da interface |
| public/api.js | Chamadas fetch para a API |
| src/server.js | Inicializa o servidor e a porta |
| src/app.js | Configura Express, arquivos estáticos, rotas e erros |
| src/routes/ | Métodos e endereços da API |
| src/controllers/ | Login, clientes, serviços e resumo |
| src/middleware/autenticacao.js | Confere a sessão |
| src/validacao.js | Confere campos e valores recebidos |
| src/duplicidade.js | Verifica cadastros repetidos |
| shared/formatacao.js | Regras de moeda, quantidade e atraso |
| src/database/schema.sql | Tabelas, índices e relacionamentos |
| src/database/migracao.js | Atualização do banco antigo com cópia de segurança |
| scripts/demonstracao.js | Cria a conta e os registros fictícios se ainda não existirem |
| test/ | Testes automatizados com bancos separados |

## Banco de dados

O SQLite é criado em **data/organizamei.sqlite** ao executar. O arquivo do banco,
as sessões e os backups não são versionados. O schema e os scripts acompanham o código.
O comando demo gera três clientes e três serviços apenas quando a conta não existe;
não substitui os registros já cadastrados. O banco pode ser examinado com um leitor SQLite.

Tabelas: usuarios, clientes, servicos e sessoes. Serviços se relacionam aos clientes
por cliente_id e usuario_id, impedindo vínculo entre contas diferentes. Preços são
armazenados em centavos. O modelo completo está em src/database/schema.sql.

## Rotas principais

| Método | Rota | Operação |
| --- | --- | --- |
| POST | /api/auth/cadastro | Criar conta |
| POST | /api/auth/login | Entrar |
| GET | /api/auth/me | Consultar conta |
| POST | /api/auth/logout | Sair |
| GET / POST | /api/clientes | Consultar / cadastrar |
| PUT / DELETE | /api/clientes/:id | Editar / excluir |
| GET / POST | /api/servicos | Consultar / cadastrar |
| PUT / PATCH / DELETE | /api/servicos/:id | Editar / mudar situação e pagamento / excluir |
| GET | /api/resumo | Totais da conta |
| GET | /api/health | Conferir conexão com o banco |

Após o login, abra /api/servicos no mesmo navegador e endereço para ver o JSON.
Para ver gravações, use F12 > Rede/Network durante uma ação no painel. Não há Swagger.
Um cliente com serviços vinculados não pode ser excluído. Pagar não conclui o serviço.

## Testes e backup

```sh
npm test
npm run backup
```

São 45 casos: 27 da API original, dois de backup, dois de formatação/datas,
13 das melhorias e um da migração. O Node mostra 47 resultados ao contar os dois agrupadores.
Os testes não alteram o banco da apresentação. O backup manual é criado em backups/.
Para restaurar, encerre o servidor, preserve o banco atual e copie o backup escolhido
para data/organizamei.sqlite. A migração do esquema antigo cria uma cópia em data/migracoes/.

## Evolução e participação

O trabalho começou com um protótipo com dados no navegador e evoluiu para API e SQLite.
O retorno exploratório de um prestador em 20/11/2026 orientou os campos opcionais,
os ajustes de valores, descrição, duplicidade, atraso e cartões.
A documentação do grupo registra Henry acompanhando telas, documentação e testes de uso;
Filipe acompanhando lógica, back-end e banco, com revisão conjunta.

Este repositório reúne a versão consolidada do projeto. O histórico disponível registra
as publicações efetivamente feitas no GitHub; etapas anteriores não foram retrodatadas.

## Escopo

Demonstração local do MVP. Publicação externa, notas fiscais, integração bancária,
recuperação de senha e mensagens automáticas ficam como evoluções futuras.
Para publicação serão necessários ambiente definido, HTTPS, cookie seguro e rotina de backup.
