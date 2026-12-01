# EcoColeta ♻️

Sistema de localização de pontos de coleta e solicitação de recolhimento
de materiais recicláveis.

## Objetivo
Facilitar o acesso da população aos pontos de coleta e aos serviços de
recolhimento, incentivando o descarte correto de resíduos.

## ODS relacionados
- ODS 11 – Cidades e comunidades sustentáveis
- ODS 12 – Consumo e produção responsáveis

## Perfis de usuário
- **Cidadão:** cadastra-se, pesquisa pontos e solicita coletas
- **Coletor:** visualiza e atualiza solicitações
- **Administrador:** gerencia usuários e pontos de coleta

## Estrutura do repositório
- `docs/` – levantamento de requisitos e diagramas
- `backend/` – API em Node.js + Express

## Como rodar o backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

API de teste: `GET /api/status`

## Teste para rodar backend
-cd backend
 npm install
 Copy-Item .env.example .env
 npm run dev

## Equipe
- Backend: (James e Uelinton)
- Frontend: (Tyson)