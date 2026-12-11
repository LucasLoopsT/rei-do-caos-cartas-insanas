# Rei Do Caos Cartas Insanas

## Publicação: GitHub Pages + Lovable Cloud

O GitHub Pages hospeda somente a interface estática. As salas, regras e mãos privadas são controladas pelo serviço publicado pela Lovable, usando o Lovable Cloud. Nenhuma chave privada deve ser adicionada ao GitHub ou ao navegador.

1. Publique este projeto pela Lovable em `https://rei-do-caos-cartas-insanas.lovable.app`, com acesso público para os jogadores.
2. O serviço fica em `/rei-do-caos-cartas-insanas/api/public/game`. O site no GitHub Pages o acessa automaticamente, sem configuração de segredos.
3. Execute novamente o workflow do GitHub Actions. Ele verifica se o serviço está disponível antes de publicar `.output/public`.
4. Abra `https://lucasloopst.github.io/rei-do-caos-cartas-insanas/`, crie uma sala e entre pelo mesmo código em outros navegadores.

Depois de alterar as regras ou o serviço, publique as mudanças pela Lovable antes do próximo deploy no GitHub Pages. A prévia usa o serviço local; o GitHub Pages usa a versão publicada, não o endereço temporário da prévia.

As funções `/_serverFn/*` não podem ser executadas no GitHub Pages. A interface usa HTTP com validação das credenciais de cada cadeira, respostas privadas sem cache e permissão de acesso entre os dois sites.

Quero desenvolver um site chamado "Rei do Caos", um jogo de cartas online multiplayer, em português brasileiro, com foco em humor ácido, combinações absurdas e partidas entre amigos.

1. Conceito do produto

O Rei do Caos é um jogo de cartas multiplayer para maiores de 18 anos.

A dinâmica consiste em combinar cartas brancas (respostas) com cartas pretas (perguntas ou frases incompletas), criando combinações absurdas e engraçadas.

O jogo acontece inteiramente no navegador.

Os jogadores poderão:

- Criar salas privadas.
- Compartilhar um código de acesso com amigos.
- Participar de partidas online em tempo real.
- Escolher cartas de suas mãos.
- Acompanhar as respostas dos outros jogadores.
- Participar das rodadas como jogadores ou como juiz.
- Acumular pontos e disputar quem será o Rei do Caos.

Não quero que o site pareça um tabuleiro virtual ou uma mesa de jogo físico. Quero uma aplicação web moderna, com uma interface de sistema de jogo, na qual as cartas sejam os elementos centrais.

Não será necessário cadastro obrigatório para participar de partidas.

2. Identidade visual

A identidade visual já possui uma direção definida e quero preservá-la.

Vou fornecer uma concept art de referência mostrando como imagino a interface durante uma partida. Utilize essa imagem como principal referência visual. Está em anexo.

O estilo que buscamos é uma mistura de:

- Minimalismo editorial.
- Humor visual inspirado em revistas como MAD.
- Ilustrações caricatas e exageradas.
- Elementos gráficos desenhados à mão.
- Interface moderna, organizada e intuitiva.

A interface precisa ser funcional e simplificada. As ilustrações devem complementar a experiência, nunca competir com as informações ou atrapalhar a leitura.

Paleta de cores

Direção inicial:

Grafite: #171717
Bege papel: #F5F0E6
Amarelo: #F4D32E
Vermelho: #E94B3C
Branco: #FFFFFF

- O amarelo será a principal cor de destaque para botões, pontuação, indicadores e ações importantes.
- O vermelho será utilizado pontualmente.
- O fundo poderá ter uma textura sutil de papel, sem exageros.

Ilustrações e personagens
Por enquanto pros personagens, pode adicionar 6, sendo 3 homens, 2 mulheres e 1 cachorro caramelo. Não precisa gerar imagem pra eles, isso vou criar depois e te mandar pra você só anexar. Pode ser só Icons por enquanto. No inicio quando o usuario estiver colocando o nome dele ele poderá ou adicionar uma imagem do dispositivo ou colocar uma dessas 6 que eu vou te mandar no futuro.

Tipografia

Utilizar tipografia expressiva e pesada nos títulos, combinada com uma fonte extremamente legível nas informações do jogo.

O nome Rei do Caos deve ter uma identidade própria, com personalidade e aparência de marca.

3. Estrutura visual da partida

Esta é uma das partes mais importantes do projeto.

A concept art apresenta uma interface que quero utilizar como referência estrutural.

A tela de partida deve possuir:

Cabeçalho: Logo Rei do Caos. Nome da sala. Código da sala com opção de copiar e compartilhar. Quantidade de jogadores conectados. Indicador de conexão em tempo real. Configurações da partida.

Painel de jogadores: Na lateral esquerda, apresentar os participantes da partida. Cada participante deverá possuir: Foto ou avatar. Apelido. Pontuação atual. Indicador visual de quem está atuando como juiz. Indicador de participação na rodada.

Quero que os jogadores tenham identidade visual própria. Inicialmente, podemos permitir que escolham um avatar ou utilizem uma imagem de perfil. Caso não tenham imagem, utilizar um avatar padrão com iniciais ou ilustração. A apresentação deve ser compacta, organizada e visualmente agradável.

Área central de jogo: A carta preta deve ser o principal elemento visual da tela. Ela apresentará a pergunta ou frase da rodada. Também deverá indicar: Número de cartas necessárias para completar a frase. Número da rodada. Quem é o juiz. Estado atual da partida. As cartas pretas precisam ter bastante destaque e boa legibilidade.

Área de respostas: Quando o jogador não for o juiz, deverá visualizar suas cartas brancas na parte inferior da tela. A mão deverá: Exibir as cartas disponíveis. Permitir selecionar e desselecionar cartas. Destacar visualmente as cartas selecionadas. Exibir a quantidade de cartas escolhidas. Ter um botão para confirmar o envio. Impedir o envio de uma quantidade incorreta de cartas.

As cartas devem ser apresentadas como componentes digitais, com interações e animações leves. Não quero que pareçam fotografias de cartas físicas sobre uma mesa.

Quando o jogador for o juiz: O juiz não deverá escolher respostas naquela rodada. Sua interface deverá apresentar um estado diferente, indicando que está aguardando os participantes. Depois que as respostas forem enviadas, o juiz deverá visualizar as combinações de forma anônima e escolher a vencedora.

4. Mecânica do jogo

Um jogador cria uma sala e se torna o anfitrião. Os demais participantes entram utilizando o código da sala. O anfitrião inicia a partida. Cada jogador recebe 10 cartas brancas. O sistema escolhe o primeiro juiz. O juiz recebe uma carta preta. Os outros jogadores escolhem suas respostas. As respostas são enviadas de maneira privada. O sistema embaralha as combinações. O juiz escolhe a resposta vencedora. O vencedor recebe 1 ponto. Os jogadores recebem novas cartas até completarem novamente suas mãos. O juiz passa para o próximo participante. O processo continua até alguém alcançar a pontuação definida.

Quero que o sistema seja preparado para perguntas que exigem mais de uma carta branca. O juiz não poderá visualizar quem enviou cada resposta antes de escolher a vencedora. O sistema deverá controlar os estados das rodadas para evitar respostas duplicadas, votos indevidos e inconsistências. Também precisamos planejar o tratamento de desconexões e retornos à partida.

5. Salas e lobby

Antes de iniciar uma partida, os jogadores deverão entrar em um lobby. O lobby deverá apresentar: Nome da sala. Código de convite. Lista de jogadores. Avatares. Identificação do anfitrião. Quantidade de participantes. Configurações da partida. Botão para iniciar.

O anfitrião poderá configurar: Pontuação necessária para vencer. Quantidade mínima e máxima de participantes. Baralhos disponíveis. Tempo para envio das respostas.

6. Sistema de baralhos e cartas

As cartas são fornecidas por mim em arquivo JSON (anexo: rei-do-caos-baralho.json, um baralho único com 245 cartas pretas e 632 brancas, já sem repetidas). Não invente nem escreva conteúdo de cartas. Não descarte, reescreva ou modifique o conteúdo original das cartas sem minha autorização. A aplicação deve ser independente do conteúdo: adicionar um novo baralho no mesmo formato não deve exigir alterações na lógica principal do jogo, e deve ser possível selecionar diferentes baralhos em uma partida.

7. Páginas do site

Landing page: apresentação do Rei do Caos e botão para jogar. Identificação do jogador: escolha de apelido e avatar. Criar sala. Entrar em sala através de código. Lobby. Partida. Resultado da rodada. Tela de vitória e ranking final. Configurações da partida.

Futuramente (não agora): Painel administrativo. Gerenciamento de baralhos. Histórico de partidas. Estatísticas. Criação de salas com regras personalizadas.

Decisões que já tomei:

- Celular primeiro: no celular, jogadores numa faixa compacta de avatares no topo, carta preta grande no centro, mão como carrossel arrastável embaixo com botão de enviar fixo. No desktop, segue o layout da concept art.
- Na concept art o juiz aparece com a mão de cartas brancas visível; isso está errado, o juiz não deve ver mão na rodada dele. O nome "Cartas Contra Tugas" na arte é só placeholder: o nome é Rei do Caos.
- A coroa fica reservada para o líder / Rei do Caos; o juiz usa outro ícone.
- Timer de resposta ligado por padrão (90s), configurável pelo anfitrião.
- Salas de 3 a 10 jogadores.
- Pontuação para vencer configurável na criação da sala (campo pré-preenchido com 7 como sugestão).
- Troca de mão permitida uma vez por partida, custando 1 ponto.
- Confirmação de maioridade 18+ na landing (um clique), além do aviso no rodapé.
- Revelação das respostas ao juiz: habilite as 2 versões (uma por vez, com todos vendo ao vivo, ou todas de uma vez), configurável através de um checkbox na criação da sala.
- Tipografia: nos títulos pode manter um estilo legal mas legível. Nos textos maiores pode ser algo mais simples.
- Foto de perfil: pode guardar no localStorage do dispositivo se possível (versão comprimida), se não for então guarda temporariamente; a cópia usada na partida é apagada quando a sala expira.
- Resultado da rodada: timer de 1 minuto, e pula quando todos os jogadores ativos clicarem para prosseguir.
- Desconexões: tolerância de 3 minutos (cadeira, mão e pontos guardados); esperar 60 segundos pelo juiz antes de anular a rodada; passar o anfitrião para o próximo jogador na ordem de entrada; pausar a partida com menos de 3 jogadores ativos.
- Sem cadastro: identidade anônima salva no navegador para reconectar na mesma cadeira.
- Todos os baralhos marcados por padrão na criação da sala.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b396e5ec-5716-43de-b2f8-5322d19b46ef).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
