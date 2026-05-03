# MetaMed | Planejador MetaCards

Este e um app simples para ajudar o aluno a descobrir em que ritmo precisa concluir os baralhos do MetaCards antes da prova.

## Como abrir

1. Abra a pasta do projeto:
   `C:\Users\gabri\Documents\Codex\2026-04-26\quero-criar-um-site-app-da`
2. Clique duas vezes no arquivo `index.html`.
3. O app abre direto no navegador, sem instalar nada.

## Como usar

1. Escolha a data em que o aluno comeca a preparacao.
2. Escolha a data limite para terminar todos os baralhos antes da prova.
3. Informe o total de baralhos do produto.
4. Informe quantos baralhos o aluno ja concluiu, se houver.
5. Defina quantos dias quer reservar apenas para revisao final.
6. Clique em `Calcular meu ritmo`.

O app mostra:

- a cada quantos dias o aluno deve terminar 1 baralho novo;
- quantos baralhos ainda faltam;
- quantos dias ficaram disponiveis para novos baralhos;
- quando comeca a revisao final;
- uma lista com a data limite de cada baralho.

## Arquivos do projeto

- `index.html`: estrutura da tela.
- `styles.css`: visual, cores, layout responsivo e estados.
- `app.js`: calculo do cronograma, validacoes e botao de copiar resumo.
- `assets/`: logos e imagens da identidade visual MetaMed/MetaCards.

## Proximos passos possiveis

- Trocar as cores para a identidade visual oficial da MetaMed.
- Colocar o numero real de baralhos do MetaCards como valor padrao.
- Adicionar exportacao em PDF ou imagem para enviar ao aluno.
- Publicar o app em um link publico, por exemplo na Vercel.

## Como alterar os dados padrao

Abra o arquivo `metacards-data.js`.

Para mudar os totais padrao, altere:

```js
defaultDeckCount: 102,
defaultCardCount: 12431,
```

Para mudar cards por baralho, altere o campo `cards` do baralho correspondente na lista `decks`.

O aluno ainda podera editar total de baralhos e total de cards na tela quando estiver usando o app.
