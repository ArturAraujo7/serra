# Walkthrough - Serra Card Game Improvements

Este documento detalha as melhorias implementadas no sistema de jogo, animações e experiência do usuário.

## Funcionalidades Implementadas

### 1. Turn Timeout & Autoplay
- **Timer de 45s**: Cada jogador tem 45 segundos para realizar sua jogada.
- **Autoplay**: Se o tempo expirar, o servidor escolhe automaticamente a melhor carta válida e executa a jogada.
- **Sincronização**: O progresso do tempo é visível para todos os jogadores na mesa através do componente `TurnTimer`.

### 2. End Game Functionality
- **Botão de Sair**: Adicionado um ícone de LogOut no canto superior direito da mesa.
- **Controle do Host**: O criador da sala pode encerrar a partida para todos. Jogadores comuns podem apenas sair da sala.
- **Sync em Tempo Real**: Todos os jogadores são redirecionados ao menu principal imediatamente quando a partida é encerrada.

### 3. Fluidez de Animação e UX
- **Pausa de 2.5s**: Quando uma mão termina, as cartas permanecem na mesa por 2.5 segundos antes de serem recolhidas.
- **Layout Inteligente**: As cartas na mesa são deslocadas em direção ao jogador que as jogou, evitando sobreposição total e permitindo ver o que foi jogado.
- **Coleta do Vira**: O último jogador a comprar cartas coleta o trunfo virado na mesa. O ícone do trunfo torna-se semitransparente para indicar que foi coletado, mas mantém a referência do naipe.

### 12. Correção da Hierarquia (Biscas)
Corrigida a lógica de força das cartas. Agora, o **Ás (A)** e o **Sete (7)** são corretamente identificados como as cartas mais fortes de cada naipe (atrás apenas das manilhas globais). Isso garante que um Ás de Espadas vença um Rei (K) de Espadas, por exemplo, conforme as regras do Serra.

### 4. Popup de Resultado da Rodada
- **Resumo Detalhado**: Ao fim de cada rodada, um modal exibe a pontuação de ambas as equipes.
- **Lista de Cartas**: Mostra todas as cartas capturadas por cada equipe durante a rodada.
- **Destaque de Biscas**: Cartas que valem pontos (A, 7, K, Q, J) recebem um contorno dourado e um selo com a pontuação.
- **Progressão**: Botão para avançar para a próxima rodada ou voltar ao menu no final da partida.

### 13. Ajustes de Hierarquia e Pontuação
Conforme solicitado, refinamos o equilíbrio do jogo:
- **Hierarquia Invertida**: O **Valete (J)** agora é mais forte que a **Dama (Q)**.
- **Novas Pontuações**:
    - **Rei (K)**: 4 pontos.
    - **Valete (J)**: 3 pontos.
    - **Dama (Q)**: 2 pontos.
- **Total da Partida**: O total de pontos possíveis em uma rodada foi ajustado para **120** (antes era 108).

### 14. Regra "A Trunfada"
Implementada a regra especial para a fase final do jogo:
- **Obrigatoriedade**: Quando o baralho termina e os jogadores estão com as últimas cartas, se o primeiro jogador da mão jogar um **Trunfo** (Naipe de Trunfo ou Manilha Global), todos os jogadores subsequentes são **obrigados** a jogar trunfo se tiverem um na mão.
- **Flexibilidade**: Se o jogador não possuir trunfos, ele permanece livre para jogar qualquer outra carta.
- **Validação**: O motor de jogo agora valida essa condição e impede jogadas ilegais, emitindo um erro específico para alertar o sistema.

### 15. Identificador de Progresso no Serra
Adicionada uma "plaquinha" visual para o jogador que está no Serra:
- **Ícone**: Um ícone de caveira estilizado.
- **Contador**: Exibição do progresso de tentativas (ex: **1/3**, **2/3**), indicando em qual rodada o jogador está tentando fugir do Serra.
- **Destaque**: O fundo vermelho com animação de pulsação foi mantido para garantir máxima visibilidade.

### 16. Animações de Embaralhar e Distribuir
Implementada uma experiência imersiva ao início de cada rodada:
- **Fase de Shuffle**: As cartas aparecem no centro da mesa "vibrando" e se movendo rapidamente, simulando o embaralhamento.
- **Fase de Deal**: Após o shuffle, as cartas voam do deck central em direção a cada jogador presente na mesa.
- **Sincronização de Turno**: O cronômetro de jogada e a fase de jogo (`PLAYING`) só são ativados automaticamente após o término visual da distribuição, garantindo que ninguém perca tempo de jogada durante a animação.

## Proof of Work / Verification

### Automated Tests
- `npm test src/lib/engine/serra.test.ts`: Verifica a lógica de pontuação e transição de fases.
- `npm test src/lib/engine/distribution.test.ts`: Verifica a coleta do trunfo ao fim do deck.

### Manual Verification
- Testado o fluxo completo de uma rodada contra bots, confirmando a exibição correta do modal e a pausa de visualização.
