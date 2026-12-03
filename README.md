# EcoColeta ♻️

Sistema de localização de pontos de coleta e apoio à destinação correta de materiais recicláveis.

## Objetivo

Facilitar o acesso da população aos pontos de coleta e aos serviços de recolhimento, incentivando o descarte correto de resíduos e contribuindo para a sustentabilidade das cidades.

## ODS relacionados

- **ODS 11** – Cidades e comunidades sustentáveis.
- **ODS 12** – Consumo e produção responsáveis.

## Tecnologias utilizadas

- Node.js
- Express
- MySQL
- JWT (autenticação)
- Bcrypt (criptografia de senhas)
- Swagger (documentação da API)

## Perfis de usuário

- **Usuário:** pode consultar os pontos de coleta disponíveis.
- **Parceiro:** pode cadastrar pontos de coleta e editar seus próprios pontos.
- **Administrador:** pode gerenciar usuários, visualizar todos os pontos e alterar o status dos pontos de coleta.

## Funcionalidades implementadas

- Cadastro e autenticação de usuários.
- Login com autenticação JWT.
- Criptografia de senhas.
- Gerenciamento de usuários.
- Cadastro, consulta e atualização de materiais.
- Cadastro e gerenciamento de pontos de coleta.
- Controle de acesso conforme o tipo de usuário.
- Documentação da API com Swagger.

## Estrutura do repositório

- docs/ – levantamento de requisitos e diagramas.
- backend/ – API desenvolvida em Node.js e Express.
- backend/database/ – estrutura do banco de dados.

## Pré-requisitos

Antes de executar o projeto, é necessário ter instalado:

- Node.js e npm.
- MySQL.
- Git.

## Como instalar e executar o backend

Clone o repositório:

bash
git clone https://github.com/2025189060007/ecocoleta.git


Entre na pasta do projeto:

bash
cd ecocoleta/backend


Instale as dependências:

bash
npm install

Crie o arquivo de configuração:

bash
cp .env.example .env


Configure as variáveis de ambiente no arquivo `.env`, incluindo os dados de conexão com o MySQL e uma chave JWT.

## Configuração do banco de dados

Crie o banco de dados:

sql
CREATE DATABASE ecocoleta;

Importe a estrutura:

bash
mysql -u root -p ecocoleta < database/schema.sql


## Executando o projeto

Para iniciar em modo de desenvolvimento:

bash
npm run dev


Para iniciar normalmente:

bash
npm start


A API será executada, por padrão, em:

`http://localhost:3000`

## Documentação e testes da API

A documentação interativa (swagger) está disponível em:

`http://localhost:3000/api-docs`

Endpoint de teste:

`GET /api/status`

## Principais rotas

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/login` | Autenticação |
| POST | `/api/usuarios` | Cadastro de usuário |
| GET | `/api/usuarios` | Listagem de usuários |
| GET | `/api/materiais` | Listagem de materiais |
| POST | `/api/materiais` | Cadastro de material |
| GET | `/api/pontos` | Listagem de pontos |
| POST | `/api/pontos` | Cadastro de ponto |
| PUT | `/api/pontos/:id` | Atualização de ponto |

Algumas rotas exigem autenticação e permissões específicas.

## Equipe

- **Backend:** James e Uelinton.
- **Frontend:** Tyson.
