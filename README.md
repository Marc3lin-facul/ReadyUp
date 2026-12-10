# ReadyUp — Encontre seu +1 para Partidas Ranqueadas

Aplicação mobile multiplataforma desenvolvida em **React Native com Expo** para resolver o bloqueio de filas ranqueadas em grupos de 4 jogadores (*4-stack*). O aplicativo conecta rapidamente parties incompletas ao 5º jogador compatível por jogo, patente/elo e função desejada.

---

## Sobre a Proposta

Em jogos competitivos 5v5 como **Valorant**, **League of Legends (Flex)**, **Overwatch 2** e **Rainbow Six Siege**, grupos com 4 jogadores são frequentemente impedidos de iniciar partidas ranqueadas ou enfrentam longas esperas para completar o time.

O **ReadyUp** oferece um feed rápido e objetivo onde o líder da party publica a vaga em aberto (`4/5`), especifica o elo mínimo, a função necessária e o estilo de comunicação, permitindo que outros jogadores solicitem entrada como `+1` ou copiem a GamerTag/Riot ID com um toque.

---

## Funcionalidades Implementadas

- **Autenticação e Controle de Acesso:**
  - Tela de Login com validação de campos e feedback visual de erro.
  - Cadastro local de novos jogadores com definição de GamerTag e jogo favorito.
  - Persistência de sessão via `AsyncStorage` (mantém o usuário autenticado ao fechar e reabrir o aplicativo).
  - Proteção de rotas privadas e fluxo funcional de Logout.
- **Feed de Lobbies (`FlatList`) e Filtros:**
  - Listagem performática com atualização por gesto (*pull-to-refresh*) e filtro rápido por jogo.
  - Cópia instantânea da GamerTag/Riot ID do líder com feedback tátil.
- **CRUD Completo de Lobbies:**
  - **Create:** Publicação de novas vagas `+1` com seleção dinâmica de patente e personagem.
  - **Read:** Visualização no feed e tela de detalhes completa da party.
  - **Update:** Edição de título, elo, função e status (`Procurando +1` ou `Lobby Completo 5/5`), além de aprovação de candidatos.
  - **Delete:** Encerramento e exclusão de lobbies com confirmação.
- **Integração com APIs Públicas (*Cache-First*):**
  - Consumo de ícones oficiais de patentes e agentes/campeões via **Valorant-API**, **Riot Data Dragon** e **OverFast API**, com cache local automático no `AsyncStorage` para resiliência offline.
- **Recursos Nativos do Expo:**
  - `expo-image-picker`: Foto de perfil capturada pela câmera ou selecionada da galeria do aparelho.
  - `expo-notifications`: Notificações locais disparadas ao publicar um lobby, solicitar vaga ou aceitar o 5º jogador.
  - `expo-haptics`: Resposta tátil nas ações principais.
  - `expo-clipboard`: Cópia rápida de identificadores de jogo.

---

## Tecnologias e Bibliotecas Utilizadas

- **Core:** React Native, Expo SDK, TypeScript
- **Navegação:** Expo Router (`Stack` + `Bottom Tabs`)
- **Gerenciamento de Estado:** React Context API (`AuthContext`)
- **Armazenamento Local:** `@react-native-async-storage/async-storage`
- **APIs Externas:** Valorant-API, Riot Data Dragon API, OverFast API
- **Recursos Nativos e UI:** `expo-image-picker`, `expo-notifications`, `expo-haptics`, `expo-clipboard`, `@expo/vector-icons`

---

## Estrutura de Diretórios

```text
├── app/                          # Rotas gerenciadas pelo Expo Router
│   ├── _layout.tsx               # Root Layout (AuthProvider + Proteção de Rotas)
│   ├── (auth)/                   # Stack Pública (Login e Cadastro)
│   ├── (tabs)/                   # Navegação por Abas (Explorar, Criar +1, Perfil)
│   └── lobby/                    # Stack de Detalhes, Candidatura e Edição
└── src/
    ├── components/               # Componentes reutilizáveis (LobbyCard, GameFilterBar, LoadingOrError)
    ├── constants/                # Configurações de jogos, funções e tags
    ├── contexts/                 # Contexto global de autenticação e sessão
    ├── services/                 # Integração com APIs (gameApi.ts) e CRUD local (lobbyStorage.ts)
    └── types/                    # Tipagens TypeScript
```

---

## Como Executar o Projeto

1. **Clone o repositório:**
   ```bash
   git clone [https://github.com/CaueAugustoSilva/ReadyUp.git](https://github.com/CaueAugustoSilva/ReadyUp.git)
   cd ReadyUp
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Inicie o servidor de desenvolvimento do Expo:**
   ```bash
   npx expo start
   ```

4. **Execute no dispositivo físico:**
   - Abra o aplicativo **Expo Go** no smartphone (Android ou iOS) e escaneie o QR Code exibido no terminal.

---

## Credenciais de Acesso para Teste

Utilize a conta pré-cadastrada abaixo para testar imediatamente o fluxo autenticado:

- **E-mail:** `teste@readyup.com`
- **Senha:** `123456`

*(Também é possível criar uma nova conta pela tela "Cadastre-se").*

---

## Capturas de Tela

> **Nota:** Adicione abaixo os prints reais tirados do smartphone antes da entrega final (ex: `screenshots/login.png`, `screenshots/feed.png`, `screenshots/criar.png`, `screenshots/perfil.png`).

| Tela de Login | Feed de Lobbies (+1) | Criar Lobby (APIs) | Perfil e Recursos Nativos |
| :---: | :---: | :---: | :---: |
| ![Login](screenshots/login.png) | ![Feed](screenshots/feed.png) | ![Criar](screenshots/criar.png) | ![Perfil](screenshots/perfil.png) |
