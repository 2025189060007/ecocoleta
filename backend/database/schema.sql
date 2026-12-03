-- =========================================================
-- EcoColeta - Banco de dados MySQL
-- Compatibilidade: MySQL 8.0+ / MariaDB 10.5+
-- Execute este arquivo no phpMyAdmin, MySQL Workbench ou terminal.
-- =========================================================

CREATE DATABASE IF NOT EXISTS ecocoleta
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ecocoleta;

-- 1. Usuários: cidadãos, parceiros e administradores.
CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    telefone VARCHAR(20) NULL,
    tipo ENUM('usuario', 'parceiro', 'admin') NOT NULL DEFAULT 'usuario',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_usuarios_email (email),
    KEY idx_usuarios_tipo_ativo (tipo, ativo)
) ENGINE=InnoDB;

-- 2. Categorias de materiais que podem ser descartados.
CREATE TABLE IF NOT EXISTS materiais (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(80) NOT NULL,
    descricao VARCHAR(255) NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    UNIQUE KEY uk_materiais_nome (nome)
) ENGINE=InnoDB;

-- 3. Pontos de coleta cadastrados por usuários parceiros ou administradores.
CREATE TABLE IF NOT EXISTS pontos_coleta (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(150) NOT NULL,
    descricao TEXT NULL,
    responsavel_id BIGINT UNSIGNED NULL,
    cep VARCHAR(9) NULL,
    logradouro VARCHAR(180) NOT NULL,
    numero VARCHAR(20) NULL,
    complemento VARCHAR(100) NULL,
    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado CHAR(2) NOT NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    telefone VARCHAR(20) NULL,
    email VARCHAR(160) NULL,
    horario_abertura TIME NULL,
    horario_fechamento TIME NULL,
    dias_funcionamento VARCHAR(120) NULL,
    status ENUM('pendente', 'aprovado', 'inativo') NOT NULL DEFAULT 'pendente',
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_pontos_responsavel
        FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    KEY idx_pontos_status (status),
    KEY idx_pontos_localizacao (cidade, estado, bairro),
    KEY idx_pontos_responsavel (responsavel_id),
    KEY idx_pontos_coordenadas (latitude, longitude)
) ENGINE=InnoDB;

-- 4. Relação N:N: materiais aceitos por cada ponto de coleta.
CREATE TABLE IF NOT EXISTS ponto_materiais (
    ponto_id BIGINT UNSIGNED NOT NULL,
    material_id INT UNSIGNED NOT NULL,
    observacao VARCHAR(255) NULL,
    PRIMARY KEY (ponto_id, material_id),
    CONSTRAINT fk_pm_ponto
        FOREIGN KEY (ponto_id) REFERENCES pontos_coleta(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_pm_material
        FOREIGN KEY (material_id) REFERENCES materiais(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    KEY idx_pm_material (material_id)
) ENGINE=InnoDB;

-- 5. Avaliações feitas pelos usuários nos pontos de coleta.
-- Cada usuário pode avaliar um mesmo ponto uma vez.
CREATE TABLE IF NOT EXISTS avaliacoes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id BIGINT UNSIGNED NOT NULL,
    ponto_id BIGINT UNSIGNED NOT NULL,
    nota TINYINT UNSIGNED NOT NULL,
    comentario VARCHAR(1000) NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_avaliacoes_nota CHECK (nota BETWEEN 1 AND 5),
    CONSTRAINT fk_avaliacoes_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_avaliacoes_ponto
        FOREIGN KEY (ponto_id) REFERENCES pontos_coleta(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    UNIQUE KEY uk_avaliacao_usuario_ponto (usuario_id, ponto_id),
    KEY idx_avaliacoes_ponto (ponto_id)
) ENGINE=InnoDB;

-- 6. Denúncias/correções enviadas pelos usuários sobre um ponto.
CREATE TABLE IF NOT EXISTS relatos_pontos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id BIGINT UNSIGNED NOT NULL,
    ponto_id BIGINT UNSIGNED NOT NULL,
    tipo ENUM('informacao_incorreta', 'ponto_fechado', 'endereco_incorreto',
              'material_nao_aceito', 'outro') NOT NULL,
    descricao TEXT NOT NULL,
    status ENUM('aberto', 'em_analise', 'resolvido', 'recusado')
        NOT NULL DEFAULT 'aberto',
    analisado_por BIGINT UNSIGNED NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_relatos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_relatos_ponto
        FOREIGN KEY (ponto_id) REFERENCES pontos_coleta(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_relatos_admin
        FOREIGN KEY (analisado_por) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    KEY idx_relatos_status (status),
    KEY idx_relatos_ponto (ponto_id)
) ENGINE=InnoDB;

-- Materiais iniciais para os filtros e cadastros do aplicativo.
INSERT IGNORE INTO materiais (nome, descricao) VALUES
('Papel', 'Jornais, revistas, folhas e papelão limpos e secos.'),
('Plástico', 'Garrafas PET, embalagens e outros plásticos aceitos pelo ponto.'),
('Vidro', 'Garrafas e potes de vidro, conforme as regras do ponto.'),
('Metal', 'Latas de alumínio, aço e outros metais recicláveis.'),
('Eletrônicos', 'Celulares, computadores, cabos e equipamentos eletrônicos.'),
('Pilhas e baterias', 'Pilhas e baterias usadas; descarte em local apropriado.'),
('Óleo de cozinha', 'Óleo de cozinha usado, armazenado em recipiente fechado.'),
('Têxteis', 'Roupas, tecidos e calçados, quando aceitos pelo ponto.'),
('Orgânicos', 'Resíduos orgânicos destinados à compostagem.'),
('Lâmpadas', 'Lâmpadas que exigem descarte específico.');

-- =========================================================
-- Consultas úteis para conferir a instalação
-- =========================================================

-- Ver materiais cadastrados:
-- SELECT * FROM materiais ORDER BY nome;

-- Listar pontos aprovados com média e quantidade de avaliações:
-- SELECT p.id, p.nome, p.cidade, p.estado,
--        ROUND(AVG(a.nota), 1) AS media_avaliacoes,
--        COUNT(a.id) AS total_avaliacoes
-- FROM pontos_coleta p
-- LEFT JOIN avaliacoes a ON a.ponto_id = p.id
-- WHERE p.status = 'aprovado'
-- GROUP BY p.id;

-- Pesquisar pontos que aceitam um material:
-- SELECT p.id, p.nome, p.bairro, p.cidade, m.nome AS material
-- FROM pontos_coleta p
-- JOIN ponto_materiais pm ON pm.ponto_id = p.id
-- JOIN materiais m ON m.id = pm.material_id
-- WHERE p.status = 'aprovado' AND m.nome = 'Plástico';
