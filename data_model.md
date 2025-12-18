## Modelo de Dados

### Fotos (Pessoas)
- `id`: Identificador único da foto (UUID)
- `nome`: Nome da pessoa na foto (string)
- `caminho_foto`: Caminho do arquivo da foto no servidor (string)

### Áudios
- `id`: Identificador único do áudio (UUID)
- `id_foto`: Referência ao ID da foto a qual o áudio pertence (UUID)
- `nome_audio`: Nome do áudio (string)
- `caminho_audio`: Caminho do arquivo de áudio no servidor (string)
- `descricao`: Descrição opcional do áudio (string)
