# AquaBila Sorteios 🎰

Aplicação web para realizar sorteios com uma roda animada e consultar os últimos resultados. Desenvolvida em **Next.js 16 (App Router), TypeScript, Tailwind CSS 4, componentes shadcn/ui** e **GitHub REST API**. Interface e documentação em português de Portugal; código em inglês.

A página `/` é pública. A página `/admin` é exclusiva do administrador. Não existe base de dados, registo de participantes, integração com pagamentos ou serviços de armazenamento pagos.

## 1. Limitações importantes da arquitetura

Antes de configurar o projeto, é importante compreender estes pontos:

- **O plano gratuito Vercel Hobby destina-se apenas a uso pessoal/não comercial.** Se este site servir a promoção comercial da loja AquaBila, a Vercel exige um plano Pro/Enterprise, segundo os seus termos. O software não necessita de serviços pagos, mas alojá-lo comercialmente na Vercel pode ter custos; em alternativa, podes alojar o Next.js num servidor próprio. Ver [Termos da Vercel](https://vercel.com/legal/terms) e [Diretrizes de utilização](https://vercel.com/docs/limits/fair-use-guidelines).
- **A Vercel não fornece um sistema de ficheiros persistente para as funções serverless.** Por isso, o ficheiro `draws.json` fica noutro repositório privado do GitHub e é atualizado pela REST API, através de commits.
- **O GitHub não é uma base de dados de baixa latência.** Um sorteio agendado faz normalmente dois commits, ao agendar e ao gerar o resultado. A informação pública pode demorar alguns segundos a atualizar, conforme a cache e o polling. É adequado para um único administrador e sorteios pouco frequentes, não para tráfego em massa nem garantias de sincronização ao milissegundo.
- **Não existem sorteios simultâneos.** É gerado um resultado por sorteio. A gravação do estado `SPINNING`, do vencedor e da entrada do histórico acontece na mesma atualização do JSON. O estado `COMPLETED` é calculado a partir de `completedAt`, sem necessitar de uma função a correr depois de cinco segundos.
- **O bloqueio de tentativas de login é apenas uma proteção básica por instância.** Em funções serverless, diferentes instâncias não partilham memória; portanto, não existe um limite distribuído robusto sem um armazenamento partilhado adicional. Usar uma palavra-passe longa e limitar o acesso a `/admin` quando possível. Não se apresentam garantias falsas de proteção contra ataques distribuídos.
- **As sessões são assinadas, não guardadas numa base de dados.** O logout apaga o cookie do browser, mas não revoga um cookie já roubado antes de expirar (máximo de 8 horas). Rodar `SESSION_SECRET` invalida todas as sessões.
- **O repositório é privado, mas o histórico de commits mantém versões anteriores.** A interface mostra os últimos 10 resultados. O JSON conserva os resultados anteriores, tal como o histórico de commits.
- **Todos os visitantes veem o mesmo resultado**, mas podem ver a animação com alguns segundos de diferença devido à latência de rede. O contador na roda é apenas ilustrativo: o vencedor é gerado por `crypto.randomInt` exclusivamente no backend.

## 2. Preparar dois repositórios

Cria dois repositórios no GitHub:

1. `aquabila-sorteios` — código-fonte da aplicação (público ou privado, à tua escolha).
2. `aquabila-sorteios-data` — **obrigatoriamente privado**, com o ficheiro `draws.json` na branch `main`.

No repositório de dados, cria exatamente este conteúdo:

```json
{
  "currentDraw": null,
  "history": []
}
```

O exemplo está também em `data/draws.example.json`, apenas como referência. **Não coloques o ficheiro de produção no diretório `public/` nem no repositório da aplicação.**

## 3. Criar o token de acesso ao GitHub

1. No GitHub abre **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Define um nome como `aquabila-sorteios-vercel`, uma data de expiração e o proprietário correto.
3. Em **Repository access**, escolhe **Only select repositories** e seleciona **apenas** `aquabila-sorteios-data`.
4. Em **Repository permissions**, define **Contents: Read and write**. A permissão de leitura de metadados é normalmente atribuída automaticamente. Não concedas permissões para administrar repositórios ou alterar workflows.
5. Gera o token e guarda-o num gestor de palavras-passe. Nunca o partilhes numa mensagem, commit, screenshot ou ficheiro versionado.

O token pode expirar ou ser revogado; nesse caso, os sorteios deixam de conseguir ser lidos/atualizados até substituíres o segredo na Vercel.

## 4. Instalação local

Requisitos: **Node.js 22+**, npm e os dois repositórios configurados. Os testes incluídos utilizam a leitura de TypeScript disponibilizada pelo Node.js 22.

```bash
git clone https://github.com/TEU_UTILIZADOR/aquabila-sorteios.git
cd aquabila-sorteios
npm install
cp .env.example .env.local
```

Gera o hash da tua palavra-passe (mínimo 12 caracteres):

```bash
npm run hash:password -- "Uma-Palavra-Passe-Longa-E-Unica!"
```

Copia o resultado para `ADMIN_PASSWORD_HASH` no `.env.local`. O hash utiliza `scrypt` com salt aleatório; a palavra-passe em texto simples **nunca** precisa de ser guardada nas variáveis de ambiente.

Gera um segredo de sessão forte:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Preenche `.env.local`:

```dotenv
GITHUB_TOKEN=github_pat_...       # Substitui pelo token real, APENAS localmente.
GITHUB_OWNER=nome-do-proprietario
GITHUB_REPO=aquabila-sorteios-data
GITHUB_BRANCH=main
GITHUB_DATA_FILE=draws.json

ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=scrypt:...:...
SESSION_SECRET=segredo_gerado_com_o_comando
```

> **É seguro usar variáveis de ambiente?** Sim, quando configuradas no ambiente privado do servidor e nunca expostas no frontend, apesar de continuarem a exigir cuidado com acessos e logs. **Não** coloques os segredos em `.env.example`, no código, em GitHub Actions *variables* públicas, nem em ficheiros enviados para o Git. O `.gitignore` exclui `.env.local`. Se um token for acidentalmente exposto, revoga-o imediatamente e cria outro.

Executa a aplicação:

```bash
npm run dev
```

Acede a **http://localhost:3000** (público) e **http://localhost:3000/admin** (administração).

### Teste local com uma cópia dos dados

Para testar sem um token de escrita, cria uma cópia local do ficheiro do repositório de dados. A aplicação só utiliza este modo em desenvolvimento quando a variável é definida explicitamente.

```bash
git -C ../aquabila-sorteios-data pull --ff-only
mkdir -p .local
cp -n ../aquabila-sorteios-data/draws.json .local/draws.json
AQUABILA_DEV_DATA_FILE="$PWD/.local/draws.json" npm run dev
```

As alterações do teste ficam em `.local/draws.json`, ignorado pelo Git. Não são enviadas ao GitHub. Para testar diretamente com o GitHub, configura as variáveis da secção anterior e executa `npm run dev` sem `AQUABILA_DEV_DATA_FILE`.

## 5. Publicar na Vercel (sem Vercel Blob)

1. Faz push **apenas do código** para `aquabila-sorteios`.
2. Em Vercel, escolhe **Add New → Project**, importa o repositório da aplicação e seleciona o framework **Next.js**.
3. Em **Project Settings → Environment Variables**, adiciona as mesmas variáveis definidas em `.env.local`, com os valores reais, para o ambiente **Production**. Se utilizares ambientes Preview, configura valores específicos para evitar que previews alterem os sorteios reais.
4. Confirma que nenhuma variável privada começa por `NEXT_PUBLIC_`.
5. Publica e valida `https://<dominio>/` e `https://<dominio>/admin`.
6. Faz login, prepara um sorteio, inicia-o e confirma o novo commit no **repositório privado dos dados**.

A **Vercel Environment Variables** é onde deves guardar `GITHUB_TOKEN` e `SESSION_SECRET`; não são variáveis de ambiente do repositório Git nem conteúdo de um `.env` enviado por commit. No caso de trocar o token ou o segredo, atualiza os valores na Vercel e faz redeploy.

O código não depende de serviços de armazenamento pagos. **Atenção:** a Vercel **não** permite utilizar o plano gratuito Hobby para fins comerciais. Para uma campanha promocional da loja, utiliza um plano comercial da Vercel ou alojamento próprio (Node.js, com `npm run build` e `npm run start`). Não é possível garantir alojamento comercial gratuito na Vercel.

## 6. Como funcionam os sorteios

### Administração

1. Em `/admin`, inicia sessão e indica o nome, os tickets mínimo e máximo e a data do sorteio.
2. A data é interpretada na hora de Lisboa. Para começar de imediato, seleciona **Iniciar agora**.
3. **Iniciar sorteio** ativa a contagem decrescente pública e no painel. Só pode existir um sorteio ativo.
4. Antes da hora marcada, o administrador pode alterar a data para a hora atual ou futura, ou cancelar o sorteio. O intervalo de tickets fica bloqueado.
5. À hora marcada, o servidor escolhe um ticket com `crypto.randomInt`. O resultado e a entrada do histórico são guardados na mesma escrita.
6. A roda anima durante cinco segundos. O número vencedor só é divulgado após esse período. Ambas as páginas mostram os últimos 10 resultados concluídos.

### Execução agendada

As páginas consultam a API periodicamente. O primeiro pedido à hora marcada ou depois dela grava o resultado. A animação usa a hora agendada como referência, pelo que uma visita tardia pode ver diretamente o resultado. Se ninguém estiver a visitar a aplicação, a gravação só acontece no pedido seguinte.

Para processar sorteios sem visitantes, configura um serviço de agendamento a chamar `GET /api/cron/draw` com o cabeçalho `Authorization: Bearer <CRON_SECRET>`. Define `CRON_SECRET` no ambiente privado com um segredo aleatório de pelo menos 32 bytes. O endpoint é idempotente e rejeita pedidos sem o segredo. Um intervalo de um minuto permite recuperar execuções pendentes, embora a chamada possa ocorrer depois da hora marcada. A configuração do agendador é externa e não é criada automaticamente. A Vercel limita a frequência dos cron jobs conforme o plano. Consulta a [documentação de cron jobs](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs).

### Participantes e persistência

A página pública mostra a roda, a contagem decrescente, o histórico e o acesso ao website AquaBila. Os números que passam durante a animação são efeitos visuais. A escolha do vencedor pertence ao servidor.

As escritas usam a GitHub Contents API com o `sha` do ficheiro. Em caso de conflito, a operação é reavaliada com uma leitura fresca. O identificador do sorteio permite repetir pedidos sem escolher outro vencedor. Se a resposta de uma escrita se perder, verifica o painel antes de criar outro sorteio.

As leituras públicas usam uma cache de curta duração e polling. A latência do GitHub e da rede pode atrasar a apresentação da roda. Para grandes volumes ou garantias de execução rigorosas, será necessário armazenamento e agendamento dedicados. O ficheiro da API Contents também tem limites de tamanho que devem ser monitorizados à medida que o histórico cresce.

## 7. API

| Endpoint | Acesso | Descrição |
|---|---|---|
| `GET /api/draw` | Público | Sorteio ativo e resultado após conclusão. |
| `GET /api/draw/history` | Público | Últimos 10 resultados concluídos. |
| `POST /api/admin/login` | Público | Inicia sessão. |
| `POST /api/admin/logout` | Admin | Termina a sessão. |
| `GET /api/admin/draw` | Admin | Estado do painel. |
| `POST /api/admin/draw/prepare` | Admin | Cria e ativa o sorteio com `id`, `name`, `minTicket`, `maxTicket` e `scheduledAt` ou `startNow`. |
| `POST /api/admin/draw/start` | Admin | Ativa um sorteio antigo em espera com `drawId` e data definida. |
| `POST /api/admin/draw/reschedule` | Admin | Altera a data com `drawId` e `scheduledAt` ou `startNow`. |
| `POST /api/admin/draw/cancel` | Admin | Cancela o sorteio com `drawId`. |
| `GET /api/cron/draw` | Segredo | Processa um sorteio vencido. |

Os endpoints POST verificam a origem. As sessões utilizam cookies HttpOnly e SameSite=Strict, com Secure em produção.

## 8. Interface e backlog

As capturas em `docs/screenshots/` usam dados simulados. A integração de WhatsApp está registada em `docs/backlog.md`.

## 9. Desenvolvimento

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run start
```

O código utiliza nomes em inglês e a interface está em português de Portugal.

## 10. Segurança

Se credenciais já tiverem sido versionadas, revoga-as nos serviços onde são usadas e gera novas. Remover o ficheiro do índice não elimina versões anteriores do histórico Git. Coordena qualquer limpeza do histórico com os restantes colaboradores.
