# Galeria de Áudios - Instruções de Instalação e Uso

## Descrição do Projeto

Este é um site completo com galeria de fotos interativas que reproduzem áudios e painel de administração para gerenciar fotos e áudios.

### Funcionalidades

- **Galeria Principal**: Visualização de fotos de pessoas com áudios associados
- **Reprodução de Áudio**: Clique na foto para ver os áudios disponíveis e reproduzi-los
- **Painel Admin**: Sistema de autenticação para gerenciar fotos e áudios
- **CRUD Completo**: Adicionar, remover e renomear fotos e áudios

## Estrutura do Projeto

```
audio-gallery/
├── backend/                    # Backend Flask
│   └── audio_gallery_backend/
│       ├── src/
│       │   ├── models/         # Modelos do banco de dados
│       │   ├── routes/         # Rotas da API
│       │   └── main.py         # Arquivo principal
│       ├── venv/               # Ambiente virtual Python
│       └── requirements.txt    # Dependências Python
└── frontend/                   # Frontend React
    └── audio-gallery-frontend/
        ├── src/                # Código fonte React
        ├── public/             # Arquivos públicos
        └── package.json        # Dependências Node.js
```

## Instalação e Execução

### Backend (Flask)

1. **Navegue para o diretório do backend:**
   ```bash
   cd backend/audio_gallery_backend
   ```

2. **Ative o ambiente virtual:**
   ```bash
   source venv/bin/activate  # Linux/Mac
   # ou
   venv\Scripts\activate     # Windows
   ```

3. **Instale as dependências (se necessário):**
   ```bash
   pip install -r requirements.txt
   ```

4. **Execute o servidor:**
   ```bash
   python src/main.py
   ```

   O backend estará disponível em: `http://localhost:5000`

### Frontend (React)

1. **Navegue para o diretório do frontend:**
   ```bash
   cd frontend/audio-gallery-frontend
   ```

2. **Instale as dependências:**
   ```bash
   pnpm install
   # ou
   npm install
   ```

3. **Execute o servidor de desenvolvimento:**
   ```bash
   pnpm run dev --host
   # ou
   npm run dev -- --host
   ```

   O frontend estará disponível em: `http://localhost:5173`

## Credenciais de Admin

- **Usuário:** admin
- **Senha:** admin123

## Como Usar

### Galeria Principal
1. Acesse `http://localhost:5173`
2. Clique nas fotos para ver os áudios disponíveis
3. Clique no botão de play para reproduzir os áudios

### Painel Administrativo
1. Clique no botão "Admin" no canto superior direito
2. Faça login com as credenciais acima
3. Use o formulário para adicionar novas fotos
4. Para cada foto, você pode adicionar múltiplos áudios
5. Use os botões de lixeira para remover fotos ou áudios

## Tecnologias Utilizadas

### Backend
- **Flask**: Framework web Python
- **SQLAlchemy**: ORM para banco de dados
- **SQLite**: Banco de dados
- **Flask-CORS**: Suporte a CORS
- **PyJWT**: Autenticação JWT

### Frontend
- **React**: Biblioteca JavaScript
- **Vite**: Build tool
- **Tailwind CSS**: Framework CSS
- **shadcn/ui**: Componentes UI
- **Lucide React**: Ícones
- **Axios**: Cliente HTTP
- **React Router**: Roteamento

## Formatos Suportados

### Fotos
- PNG, JPG, JPEG, GIF

### Áudios
- MP3, WAV, OGG, M4A

## Estrutura da API

### Endpoints Principais

- `GET /api/fotos` - Lista todas as fotos com seus áudios
- `POST /api/fotos` - Adiciona uma nova foto
- `DELETE /api/fotos/{id}` - Remove uma foto
- `POST /api/fotos/{id}/audios` - Adiciona áudio a uma foto
- `DELETE /api/audios/{id}` - Remove um áudio
- `POST /api/auth/login` - Autenticação admin

## Observações

- Os arquivos são salvos nas pastas `uploads/fotos` e `uploads/audios` no backend
- O banco de dados SQLite é criado automaticamente em `src/database/app.db`
- O sistema usa autenticação JWT para o painel admin
- Todas as operações de CRUD são protegidas por autenticação

