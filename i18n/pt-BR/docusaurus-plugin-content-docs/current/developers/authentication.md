---
title: Chaves de acesso e login para aplicativos
sidebar_label: Chaves de acesso
sidebar_position: 2
description: "Como seu código comprova que pode ler seus registros do Rent Party: chaves de acesso e seus escopos, a regra de dez minutos para ver uma chave de novo, datas de término, OAuth para aplicativos, limites de solicitações e o formato dos erros."
topics: [account]
last_update:
  date: 2026-12-11
---

Uma chave de acesso é um segredo longo que seu código envia em toda solicitação como `Authorization: Bearer <key>`. Você a cria em **Configurações → Outros aplicativos**, marca o que ela pode ver, escolhe quando ela deixa de funcionar e pode removê-la quando quiser. Um aplicativo conectado por você usa OAuth, então você nunca precisa entregar uma chave a ele.

## Como criar uma chave? {#make-a-token}

1. Abra **Configurações → Outros aplicativos → Chaves de acesso** e escolha **Criar chave de acesso**.
2. Dê um nome que faça sentido daqui a um mês. *Planilha das noites de jogos* é melhor que *chave 1*.
3. Marque o que ela pode ver e escolha quando ela deixa de funcionar.
4. Escolha **Criar chave**. Ela aparece inteira, com um botão para copiar. Guarde-a em um local seguro antes de fechar o painel.

Depois, a lista mostra o nome de cada chave, o que ela pode ver, seus primeiros caracteres, a data de término e quando foi usada pela última vez. Nunca mostra a chave inteira. Você recebe um e-mail sempre que uma chave é criada ou substituída; assim, uma chave que você não criou não passa despercebida.

## Posso ver uma chave novamente? {#reveal}

Sim, até **dez minutos após entrar na conta**. Escolha **Mostrar** na linha da chave:

| Quando | O que acontece |
|---|---|
| Você entrou há menos de dez minutos | A chave aparece. Ela volta a ficar oculta depois de um minuto ou quando você sai do campo. |
| Você entrou há mais tempo | O Rent Party avisa e oferece **Entre novamente para mostrar**, que leva você de volta à mesma linha. |
| A verificação em duas etapas está ativa | Você também informa um código do aplicativo autenticador, mesmo dentro dos dez minutos. |

Por que esse cuidado? Manter a sessão aberta por semanas é prático, mas um celular emprestado também está com a sessão aberta. Um login recente confirma que é você quem está pedindo. **Mostrar** funciona dez vezes por hora, cada uso fica registrado na sua conta, e uma chave nunca é enviada por e-mail.

## O que significam os escopos? {#scopes}

Cada parte do seu registro tem um escopo de leitura. Partidas salvas têm mais um:

| Escopo | O que permite à chave |
|---|---|
| `<part>:read` | Ler seu perfil e estatísticas, resultados de partidas concluídas, conquistas e histórico de pontuação ou partidas salvas |
| `saves:delete` | Remover uma das suas partidas salvas |

Nenhum escopo altera uma partida, perfil ou resultado. Os nomes exatos estão no [arquivo OpenAPI](./api.md#reference).

**Remover exige permissão própria.** Ler partidas salvas não permite que a chave as remova. O escopo de remoção aparece separado na tela, em **O que pode alterar**, e fica desativado até você marcá-lo. Os escopos de uma chave não aumentam depois da criação. Se precisar de mais acesso, crie outra chave e remova a antiga. Nenhuma chave pode receber permissão de equipe, em hipótese alguma.

## Por quanto tempo uma chave vale? {#expiry}

Você escolhe **30, 90 ou 365 dias** ou **Nunca**. Uma chave que pode remover partidas salvas precisa de uma data de término; por isso, a opção **Nunca** fica desativada enquanto essa caixa estiver marcada. A lista mostra a data de término de cada chave. O Rent Party envia um e-mail para você sete dias antes da data de término de uma chave, a menos que você já a tenha substituído. Depois dessa data, todas as solicitações feitas com ela recebem `401`.

## Como substituir ou remover uma chave? {#rotate-and-revoke}

- **Substituir** cria uma chave nova com o mesmo nome e os mesmos escopos. Ela vale por 90 dias ou não tem data de término, se a antiga não tinha. A chave antiga continua funcionando por 24 horas enquanto você coloca a nova no seu código; depois, deixa de funcionar.
- **Remover** encerra o acesso da chave imediatamente. A próxima solicitação feita com ela recebe `401`. Pressione o botão duas vezes para confirmar. Não há caixa de diálogo.

Excluir sua conta Rent Party também remove todas as chaves, aplicativos conectados e webhooks.

## Como um aplicativo se conecta sem chave? {#oauth}

Por OAuth 2.1, o mesmo login usado por assistentes de IA. O aplicativo leva você à página de consentimento do Rent Party em `https://rentparty.aoneahsan.com/oauth/consent`, que mostra:

- o nome do aplicativo e o endereço ao qual você voltará;
- a conta Rent Party que ele acessará;
- o que está pedindo, em frases simples, com leitura e remoção em grupos separados e caixas de seleção próprias; a remoção começa desmarcada;
- **Autorizar** e **Negar**, lado a lado.

Com a verificação em duas etapas ativada, Autorizar pede um código. Depois, o aplicativo aparece em **Configurações → Outros aplicativos → Aplicativos conectados**, onde você pode renomeá-lo ou removê-lo. A remoção encerra o acesso já na próxima solicitação. Saiba mais em [Assistentes de IA](./mcp.md#consent).

## Quantas solicitações posso enviar? {#rate-limits}

Cada chave e cada aplicativo conectado pode fazer **120 solicitações por minuto**. Acima disso, há um total diário para sua conta, definido pelo plano. Todas as suas chaves e aplicativos compartilham esse total; criar mais chaves não aumenta o limite. Configurações → Outros aplicativos mostra os números do seu plano ao lado da contagem de hoje, que recomeça à meia-noite UTC.

Toda resposta traz três cabeçalhos:

| Cabeçalho | Significado |
|---|---|
| `RateLimit-Limit` | Número de solicitações permitido nesta janela |
| `RateLimit-Remaining` | Solicitações restantes |
| `RateLimit-Reset` | Segundos até a janela reiniciar |

Se ultrapassar o limite, você recebe `429` com o cabeçalho `Retry-After`. Espere esse número de segundos e tente novamente.

Se enviar muitas solicitações no mesmo instante, a plataforma de hospedagem pode responder `546` antes mesmo de elas chegarem ao Rent Party. Envie uma após a outra ou em pequenos grupos e tente novamente após um segundo se receber `546`.

## Como é um erro? {#errors}

Todos os erros, em todas as rotas, seguem o mesmo formato:

```json
{
  "error": {
    "code": "reauth_required",
    "message": "Sign in again to do this. Revealing or creating a key needs a sign-in from the last 10 minutes.",
    "details": { "max_age_seconds": 600, "needs_aal2": false },
    "correlation_id": "…"
  }
}
```

Trate `code` no seu programa. `message` é para pessoas e pode mudar. Vai nos escrever sobre uma solicitação que falhou? Informe o `correlation_id`. Ele nos ajuda a localizar aquela solicitação específica.

| Status | Geralmente significa |
|---|---|
| `401` | Chave ausente, incorreta, removida ou vencida |
| `403` | A chave não tem um escopo necessário (`details` informa qual) ou é preciso entrar novamente |
| `404` | Não existe um registro com esse identificador nos seus dados, inclusive quando ele pertence a outra pessoa |
| `429` | Limite de solicitações atingido. Veja `Retry-After` |

A lista completa de códigos está no [arquivo OpenAPI](./api.md#reference).
