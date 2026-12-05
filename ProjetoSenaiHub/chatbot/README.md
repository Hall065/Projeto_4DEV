# Nexus — Copiloto SENAI HUB

Backend Python do copiloto contextual do SENAI HUB. Ele valida o JWT do Supabase, relê somente dados permitidos pela sessão, oferece sugestões determinísticas, salva o histórico e usa a Groq apenas para síntese e recomendações.

## Configuracao

1. Crie um ambiente virtual Python, se desejar.
2. Instale as dependencias:

```bash
pip install -r requirements.txt
```

3. Copie `.env.example` para `.env` e preencha:

```env
GROQ_API_KEY=
SUPABASE_URL=
SUPABASE_ANON_KEY=
```

Segredos ficam exclusivamente no `.env` deste backend. O processo não lê o `.env` mobile e não usa `service_role`.

Os limites locais podem ser ajustados com `CHATBOT_RATE_LIMIT_REQUESTS`, `CHATBOT_RATE_LIMIT_WINDOW_SECONDS` e `CHATBOT_MAX_CONCURRENT_PER_USER`. Em produção com múltiplos workers, preserve o mesmo contrato em um gateway ou armazenamento compartilhado.

## Contratos principais

- `POST /suggestions`: até quatro sugestões determinísticas conforme rota, papel e fontes carregadas; não chama o modelo.
- `POST /chat`: resposta textual com metadados estruturados para título, resumo, métricas, evidências, limitações, plano e continuidades validadas.
- Toda rota funcional exige Bearer token válido; alunos permanecem sem acesso ao assistente.
- Logs registram somente referência opaca do ator, papel, rota, fontes, latência, status e categoria de erro. Perguntas e respostas não são registradas.

## Execucao

```bash
python python.py
```

Ou:

```bash
uvicorn python:app --host 0.0.0.0 --port 8000 --reload
```

No app Expo, configure:

```env
EXPO_PUBLIC_CHATBOT_API_URL=http://localhost:8000
```

Em Android Emulator, normalmente use `http://10.0.2.2:8000`.
