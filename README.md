# ReadyUp 🎮

Aplicativo mobile desenvolvido em **React Native** com **Expo Router** para conectar grupos incompletos (`4/5`) a jogadores disponíveis (`+1`) em jogos competitivos, eliminando a espera nas filas ranqueadas.

---
# Sobre a Proposta

Em jogos competitivos 5v5 como **Valorant**, **League of Legends (Flex)**, **Overwatch 2** e **Rainbow Six Siege**, grupos com 4 jogadores são frequentemente impedidos de iniciar partidas ranqueadas ou enfrentam longas esperas para completar o time.

O **ReadyUp** oferece um feed rápido e objetivo onde o líder da party publica a vaga em aberto (`4/5`), especifica o elo mínimo, a função necessária e o estilo de comunicação, permitindo que outros jogadores solicitem entrada como `+1` ou copiem a GamerTag/Riot ID com um toque.

---
## Funcionalidades

* **Feed de Lobbies com Expiração Automática:** Salas ativas por **30 minutos** com contador regressivo, filtro horizontal por jogo, ordenação automática (ativos no topo) e renovação rápida (`+30m`) pelo líder da party.
* **Modo Solo (Radar de Jogadores):** Jogadores avulsos podem ativar o status de disponibilidade para aparecerem em destaque para grupos `4/5` que precisam fechar time.
* **Criação e Gestão de Salas:** Escolha do jogo, elo mínimo geral com emblemas visuais, função/rota necessária, preferências (`Mic Obrigatório`, `Sem Tilt`, `Tryhard`, etc.), aprovação de solicitações e **Chat** integrado com respostas rápidas.
* **Perfil Multi-Jogo & Vitrine estilo Steam:**
  * Configuração independente por jogo (**Tag/ID**, **Elo Geral** e até **3 personagens favoritos**).
  * Personalização visual com **Card de Capa**, foto de perfil (câmera ou galeria), bio, sistema de **Seguidores/Seguindo** e **Nível** calculado pela reputação.
* **Sistema de Reputação:** Avaliações rápidas (`Boa Call`, `Sem Tilt`, `Trabalho em Equipe` e `Pontual`) nos perfis públicos e pós-lobby.

---

## Bibliotecas e Tecnologias Utilizadas

| Categoria | Biblioteca / Pacote | Finalidade no Projeto |
| :--- | :--- | :--- |
| **Core & Framework** | `expo` / `react-native` / `typescript` | Base multiplataforma e tipagem estática |
| **Navegação** | `expo-router` | Roteamento baseado em arquivos, abas (`Tabs`) e rotas dinâmicas (`Stack`) |
| **Persistência Local** | `@react-native-async-storage/async-storage` | Armazenamento local de sessão, usuários, lobbies e cache das APIs |
| **Área de Transferência** | `expo-clipboard` | Cópia da GamerTag / ID com um toque |
| **Câmera e Galeria** | `expo-image-picker` | Captura e seleção de foto para o avatar do usuário |
| **Feedback Tátil** | `expo-haptics` | Vibração tátil ao copiar tags, criar salas, seguir perfis e enviar mensagens |
| **Notificações** | `expo-notifications` | Alertas locais ao publicar lobbies, solicitar vaga e fechar times (`5/5`) |
| **Interface & Ícones** | `@expo/vector-icons` (`Ionicons`) | Ícones vetoriais da interface e emblemas de reputação |
| **Layout Seguro** | `react-native-safe-area-context` / `expo-status-bar` | Ajuste automático às barras de status e entalhes da tela |

---

## Jogos Suportados e APIs Integradas

| Jogo | Dados Dinâmicos | Fonte |
| :--- | :--- | :--- |
| **Valorant** | Agentes, elos gerais e Playercards (capas) | [Valorant-API](https://valorant-api.com/) |
| **League of Legends** | Campeões, Splash Arts e brasões de elo | [Riot Data Dragon](https://developer.riotgames.com/docs/lol) & CommunityDragon |
| **Overwatch 2** | Heróis e ícones de patente | [OverFast API](https://overfast-api.tekrop.fr/) |
| **Rainbow Six Siege** | Operadores e patentes táticas | Configuração local integrada |

---

## Estrutura do Projeto

```text
├── app/
│   ├── (auth)/             # Login e cadastro rápido
│   ├── (tabs)/             # Navegação principal (Explorar, Criar, Perfil)
│   ├── lobby/
│   │   ├── [id].tsx        # Detalhes da sala, solicitações e chat
│   │   └── edit/[id].tsx   # Edição de lobby
│   ├── player/[id].tsx     # Perfil público estilo Steam e botão Seguir
│   ├── profile/edit.tsx    # Edição de avatar, bio e escolha de Card
│   └── _layout.tsx         # Roteamento raiz e controle de sessão
├── assets/
│   └── screenshots/        # Capturas de tela da aplicação
└── src/
    ├── components/         # LobbyCard, GameFilterBar, RankEmblem, LoadingOrError
    ├── constants/          # Configurações dos jogos, cores e selos de reputação
    ├── contexts/           # AuthContext (sessão, perfis multi-jogo, reputação e Modo Solo)
    ├── services/           # gameApi (integração + cache) e lobbyStorage (CRUD + TTL)
    └── types/              # Tipagens TypeScript
```

---
## Capturas de Tela

| Explorar (Lobbies & Modo Solo) | Criar Lobby | Detalhes & Chat |
| :---: | :---: | :---: |
| ![Explorar](./assets/screenshots/tela_inicial.png) | ![Criar Lobby](./assets/screenshots/criar_lobby.png) | ![Criar Conta](./assets/screenshots/criar_conta.png) |

| Perfil Estilo Steam | Editar Perfil & Cards | Vitrine Pública |
| :---: | :---: | :---: |
| ![Meu Perfil](./assets/screenshots/perfil_usuario.png) | ![Editar Perfil](./assets/screenshots/editar_perfil.png) | ![Perfil Público](./assets/screenshots/vitrine_perfil.png) |

*(Substitua os caminhos `./assets/screenshots/...` pelos arquivos das suas capturas de tela).*

---

## Como Executar

1. **Instale as dependências:**
   ```bash
   npm install
   ```

2. **Inicie o servidor de desenvolvimento:**
   ```bash
   npx expo start
   ```
   *(Caso utilize redes com bloqueio de portas/firewall, inicie em modo túnel com `npx expo start --tunnel`).*

3. **Abra no dispositivo:** Escaneie o QR Code utilizando o aplicativo **Expo Go** (Android ou iOS).

---

## Conta de Demonstração

Para testar rapidamente sem precisar criar um novo cadastro:

* **E-mail:** `teste@readyup.com`
* **Senha:** `123456`
