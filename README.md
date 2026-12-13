# ReadyUp 🎮

Aplicativo mobile desenvolvido em **React Native** com **Expo Router** para conectar grupos incompletos (`4/5`) a jogadores disponíveis (`+1`) em jogos competitivos, eliminando a espera nas filas ranqueadas.

---

## Funcionalidades

* **Feed de Lobbies com Expiração Automática:** Salas ativas por **30 minutos** com contador regressivo em tempo real, filtro horizontal por jogo e renovação rápida (`+30m`) pelo líder da party.
* **Modo Solo (Radar de Jogadores):** Jogadores avulsos podem ativar o status de disponibilidade para aparecerem em destaque para grupos `4/5` que precisam fechar time.
* **Criação e Gestão de Salas:** Escolha do jogo, elo mínimo geral com emblemas visuais, função/rota necessária, preferências (`Mic Obrigatório`, `Sem Tilt`, `Tryhard`, etc.), aprovação de solicitações e **Chat** integrado com respostas rápidas.
* **Perfil Multi-Jogo & Vitrine estilo Steam:**
  * Configuração independente por jogo (**Tag/ID**, **Elo Geral** e até **3 personagens favoritos**).
  * Personalização visual com **Card de Capa**, foto de perfil (câmera ou galeria), bio, sistema de **Seguidores/Seguindo** e **Nível** calculado pela reputação.
* **Sistema de Reputação:** Avaliações rápidas (`Boa Call`, `Sem Tilt`, `Trabalho em Equipe` e `Pontual`) nos perfis e pós-lobby.
* **Recursos Nativos:** Cópia de GamerTag com um toque (`expo-clipboard`), resposta tátil (`expo-haptics`), notificações locais (`expo-notifications`) e persistência local (`AsyncStorage`).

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
└── src/
    ├── components/         # LobbyCard, GameFilterBar, RankEmblem, LoadingOrError
    ├── constants/          # Configurações dos jogos, cores e selos de reputação
    ├── contexts/           # AuthContext (sessão, perfis multi-jogo, reputação e Modo Solo)
    ├── services/           # gameApi (integração + cache) e lobbyStorage (CRUD + TTL)
    └── types/              # Tipagens TypeScript
```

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
