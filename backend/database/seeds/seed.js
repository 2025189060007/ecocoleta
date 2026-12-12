const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const bcrypt = require('bcrypt');
const db = require('../../src/config/database');

const SENHA_PADRAO = 'Senha123';

const USUARIOS_SEED = [
  {
    nome: 'Mariana Souza (Admin)',
    email: 'admin@ecocoleta.com',
    telefone: '71999990001',
    tipo: 'admin',
    ativo: true,
  },
  {
    nome: 'Carlos Mendes (Parceiro)',
    email: 'parceiro@ecocoleta.com',
    telefone: '71999990002',
    tipo: 'parceiro',
    ativo: true,
  },
  {
    nome: 'Cooperativa Recicla Bahia',
    email: 'parceiro2@ecocoleta.com',
    telefone: '71999990003',
    tipo: 'parceiro',
    ativo: true,
  },
  {
    nome: 'João Oliveira',
    email: 'usuario@ecocoleta.com',
    telefone: '71999990004',
    tipo: 'usuario',
    ativo: true,
  },
  {
    nome: 'Ana Costa (Inativa)',
    email: 'inativo@ecocoleta.com',
    telefone: '71999990005',
    tipo: 'usuario',
    ativo: false,
  },
];

const MATERIAIS_SEED = [
  {
    nome: 'Papel',
    descricao: 'Jornais, revistas, folhas e papelão limpos e secos.',
    ativo: true,
  },
  {
    nome: 'Plástico',
    descricao: 'Garrafas PET, embalagens e outros plásticos aceitos pelo ponto.',
    ativo: true,
  },
  {
    nome: 'Vidro',
    descricao: 'Garrafas e potes de vidro, conforme as regras do ponto.',
    ativo: true,
  },
  {
    nome: 'Metal',
    descricao: 'Latas de alumínio, aço e outros metais recicláveis.',
    ativo: true,
  },
  {
    nome: 'Eletrônicos',
    descricao: 'Celulares, computadores, cabos e equipamentos eletrônicos.',
    ativo: true,
  },
  {
    nome: 'Pilhas e baterias',
    descricao: 'Pilhas e baterias usadas; descarte em local apropriado.',
    ativo: true,
  },
  {
    nome: 'Óleo de cozinha',
    descricao: 'Óleo de cozinha usado, armazenado em recipiente fechado.',
    ativo: true,
  },
  {
    nome: 'Têxteis',
    descricao: 'Roupas, tecidos e calçados, quando aceitos pelo ponto.',
    ativo: true,
  },
  {
    nome: 'Orgânicos',
    descricao: 'Resíduos orgânicos destinados à compostagem.',
    ativo: true,
  },
  {
    nome: 'Lâmpadas',
    descricao: 'Lâmpadas que exigem descarte específico.',
    ativo: true,
  },
  {
    nome: 'Isopor',
    descricao: 'Bandejas e embalagens limpas (categoria inativa de exemplo).',
    ativo: false,
  },
];

const PONTOS_SEED = [
  {
    nome: 'Ecoponto Barra',
    descricao: 'Ponto de entrega voluntária próximo ao Farol da Barra com recebimento diário.',
    responsavelEmail: 'parceiro@ecocoleta.com',
    cep: '40140-130',
    logradouro: 'Avenida Oceânica',
    numero: '520',
    complemento: 'Ao lado da praça',
    bairro: 'Barra',
    cidade: 'Salvador',
    estado: 'BA',
    latitude: -13.01032,
    longitude: -38.53264,
    telefone: '7133331001',
    email: 'barra@ecocoleta.com',
    horario_abertura: '08:00:00',
    horario_fechamento: '17:00:00',
    dias_funcionamento: 'Segunda a sábado',
    status: 'aprovado',
    materiais: ['Papel', 'Plástico', 'Vidro', 'Metal'],
  },
  {
    nome: 'Ponto Verde Pituba',
    descricao: 'Recebe recicláveis secos e pequenos eletrônicos com fácil acesso.',
    responsavelEmail: 'parceiro@ecocoleta.com',
    cep: '41830-450',
    logradouro: 'Rua Ceará',
    numero: '180',
    complemento: 'Galpão B',
    bairro: 'Pituba',
    cidade: 'Salvador',
    estado: 'BA',
    latitude: -13.00125,
    longitude: -38.45892,
    telefone: '7133331002',
    email: 'pituba@ecocoleta.com',
    horario_abertura: '09:00:00',
    horario_fechamento: '18:00:00',
    dias_funcionamento: 'Segunda a sexta',
    status: 'aprovado',
    materiais: ['Eletrônicos', 'Pilhas e baterias', 'Papel', 'Plástico'],
  },
  {
    nome: 'Cooperativa Rio Vermelho',
    descricao: 'Cooperativa parceira especializada em óleo de cozinha, vidros e metais.',
    responsavelEmail: 'parceiro2@ecocoleta.com',
    cep: '41950-010',
    logradouro: 'Rua da Paciência',
    numero: '310',
    complemento: null,
    bairro: 'Rio Vermelho',
    cidade: 'Salvador',
    estado: 'BA',
    latitude: -13.01248,
    longitude: -38.49045,
    telefone: '7133331003',
    email: 'riovermelho@ecocoleta.com',
    horario_abertura: '08:30:00',
    horario_fechamento: '16:30:00',
    dias_funcionamento: 'Terça a sábado',
    status: 'aprovado',
    materiais: ['Óleo de cozinha', 'Vidro', 'Metal'],
  },
  {
    nome: 'Posto Comunitário Itapuã',
    descricao: 'Ponto sem coordenadas cadastradas para testar busca por endereço e mapa externo.',
    responsavelEmail: 'parceiro2@ecocoleta.com',
    cep: '41635-150',
    logradouro: 'Avenida Dorival Caymmi',
    numero: '1400',
    complemento: 'Box 04',
    bairro: 'Itapuã',
    cidade: 'Salvador',
    estado: 'BA',
    latitude: null,
    longitude: null,
    telefone: '7133331004',
    email: null,
    horario_abertura: '08:00:00',
    horario_fechamento: '14:00:00',
    dias_funcionamento: 'Sábados',
    status: 'aprovado',
    materiais: ['Papel', 'Plástico', 'Têxteis'],
  },
  {
    nome: 'Ecoponto Campo Grande',
    descricao: 'Novo ponto aguardando análise e aprovação da administração.',
    responsavelEmail: 'parceiro@ecocoleta.com',
    cep: '40080-121',
    logradouro: 'Praça Dois de Julho',
    numero: '45',
    complemento: null,
    bairro: 'Campo Grande',
    cidade: 'Salvador',
    estado: 'BA',
    latitude: -12.98889,
    longitude: -38.52083,
    telefone: '7133331005',
    email: 'campogrande@ecocoleta.com',
    horario_abertura: '09:00:00',
    horario_fechamento: '17:00:00',
    dias_funcionamento: 'Segunda a sexta',
    status: 'pendente',
    materiais: ['Lâmpadas', 'Pilhas e baterias', 'Eletrônicos'],
  },
  {
    nome: 'Ponto Temporário Pelourinho',
    descricao: 'Ponto inativo de exemplo para testar filtros e reativação.',
    responsavelEmail: 'admin@ecocoleta.com',
    cep: '40026-280',
    logradouro: 'Largo do Pelourinho',
    numero: '12',
    complemento: null,
    bairro: 'Centro Histórico',
    cidade: 'Salvador',
    estado: 'BA',
    latitude: -12.97141,
    longitude: -38.50842,
    telefone: null,
    email: null,
    horario_abertura: '10:00:00',
    horario_fechamento: '16:00:00',
    dias_funcionamento: 'Segunda a sexta',
    status: 'inativo',
    materiais: ['Papel', 'Plástico'],
  },
  {
    nome: 'Ecoponto Centro Camaçari',
    descricao: 'Ponto central de entrega voluntária próximo ao centro comercial de Camaçari.',
    responsavelEmail: 'parceiro@ecocoleta.com',
    cep: '42800-075',
    logradouro: 'Avenida Radial A',
    numero: '450',
    complemento: 'Próximo ao terminal rodoviário',
    bairro: 'Centro',
    cidade: 'Camaçari',
    estado: 'BA',
    latitude: -12.69962,
    longitude: -38.32645,
    telefone: '7136212001',
    email: 'centro.camacari@ecocoleta.com',
    horario_abertura: '08:00:00',
    horario_fechamento: '17:00:00',
    dias_funcionamento: 'Segunda a sábado',
    status: 'aprovado',
    materiais: ['Papel', 'Plástico', 'Vidro', 'Metal'],
  },
  {
    nome: 'Ponto Recicla Abrantes',
    descricao: 'Recebe eletrônicos, pilhas e óleo de cozinha na região de Vila de Abrantes.',
    responsavelEmail: 'parceiro2@ecocoleta.com',
    cep: '42827-000',
    logradouro: 'Estrada do Coco',
    numero: 'Km 11',
    complemento: 'Loja 02',
    bairro: 'Vila de Abrantes',
    cidade: 'Camaçari',
    estado: 'BA',
    latitude: -12.82585,
    longitude: -38.25472,
    telefone: '7136212002',
    email: 'abrantes@ecocoleta.com',
    horario_abertura: '09:00:00',
    horario_fechamento: '18:00:00',
    dias_funcionamento: 'Segunda a sexta',
    status: 'aprovado',
    materiais: ['Eletrônicos', 'Pilhas e baterias', 'Óleo de cozinha'],
  },
  {
    nome: 'Ecoponto Gleba B',
    descricao: 'Ponto em bairro residencial aguardando aprovação administrativa.',
    responsavelEmail: 'parceiro@ecocoleta.com',
    cep: '42803-110',
    logradouro: 'Rua da Gleba B',
    numero: '85',
    complemento: null,
    bairro: 'Gleba B',
    cidade: 'Camaçari',
    estado: 'BA',
    latitude: -12.7072,
    longitude: -38.3341,
    telefone: '7136212003',
    email: null,
    horario_abertura: '08:00:00',
    horario_fechamento: '16:00:00',
    dias_funcionamento: 'Segunda a sábado',
    status: 'pendente',
    materiais: ['Papel', 'Plástico', 'Orgânicos'],
  },
];

async function seed() {
  const senhaHash = await bcrypt.hash(SENHA_PADRAO, 10);
  const usuarioIdsByEmail = new Map();

  for (const user of USUARIOS_SEED) {
    const [existing] = await db.query(
      'SELECT id FROM usuarios WHERE email = ?',
      [user.email]
    );

    if (existing.length > 0) {
      usuarioIdsByEmail.set(user.email, existing[0].id);
    } else {
      const [result] = await db.query(
        `INSERT INTO usuarios (nome, email, senha_hash, telefone, tipo, ativo)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [user.nome, user.email, senhaHash, user.telefone, user.tipo, user.ativo]
      );
      usuarioIdsByEmail.set(user.email, result.insertId);
    }
  }

  const materialIdsByName = new Map();

  for (const mat of MATERIAIS_SEED) {
    const [existing] = await db.query(
      'SELECT id FROM materiais WHERE nome = ?',
      [mat.nome]
    );

    if (existing.length > 0) {
      materialIdsByName.set(mat.nome, existing[0].id);
    } else {
      const [result] = await db.query(
        `INSERT INTO materiais (nome, descricao, ativo)
         VALUES (?, ?, ?)`,
        [mat.nome, mat.descricao, mat.ativo]
      );
      materialIdsByName.set(mat.nome, result.insertId);
    }
  }

  for (const ponto of PONTOS_SEED) {
    const [existing] = await db.query(
      'SELECT id FROM pontos_coleta WHERE nome = ?',
      [ponto.nome]
    );

    let pontoId;
    if (existing.length > 0) {
      pontoId = existing[0].id;
    } else {
      const responsavelId = usuarioIdsByEmail.get(ponto.responsavelEmail) || null;
      const [result] = await db.query(
        `INSERT INTO pontos_coleta (
          nome, descricao, responsavel_id, cep, logradouro, numero, complemento,
          bairro, cidade, estado, latitude, longitude, telefone, email,
          horario_abertura, horario_fechamento, dias_funcionamento, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ponto.nome,
          ponto.descricao,
          responsavelId,
          ponto.cep,
          ponto.logradouro,
          ponto.numero,
          ponto.complemento,
          ponto.bairro,
          ponto.cidade,
          ponto.estado,
          ponto.latitude,
          ponto.longitude,
          ponto.telefone,
          ponto.email,
          ponto.horario_abertura,
          ponto.horario_fechamento,
          ponto.dias_funcionamento,
          ponto.status,
        ]
      );
      pontoId = result.insertId;
    }

    for (const nomeMaterial of ponto.materiais) {
      const materialId = materialIdsByName.get(nomeMaterial);
      if (materialId) {
        await db.query(
          `INSERT IGNORE INTO ponto_materiais (ponto_id, material_id)
           VALUES (?, ?)`,
          [pontoId, materialId]
        );
      }
    }
  }

  console.log('Seed executado com sucesso!');
  console.log('Contas de teste (senha padrão: Senha123):');
  console.log('- Admin:     admin@ecocoleta.com');
  console.log('- Parceiro:  parceiro@ecocoleta.com');
  console.log('- Parceiro2: parceiro2@ecocoleta.com');
  console.log('- Usuário:   usuario@ecocoleta.com');
  console.log('- Inativo:   inativo@ecocoleta.com');
}

seed()
  .catch((err) => {
    console.error('Erro ao executar seed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });
