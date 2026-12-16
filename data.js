// Catálogo padrão de serviços e consumo de materiais (valores de referência — ajuste em Configurações).
// mats: n = material, c = consumo por unidade do serviço, e = tamanho da embalagem, en = nome da embalagem
//       placa = nº de faces de chapa drywall (calculado pelo tamanho da chapa escolhido)
//       area = área de uma peça em m² (ex.: plaquinha 60x60 = 0,36)
const M = {
  forroDW: [
    { n: 'Chapa drywall ST', placa: 1 },
    { n: 'Perfil F530', c: 1.9, e: 3, en: 'barra 3 m' },
    { n: 'Cantoneira / guia perimetral', c: 0.8, e: 3, en: 'barra 3 m' },
    { n: 'Regulador F530 + pendural', c: 1.2, e: 1, en: 'un' },
    { n: 'Parafuso placa 25 mm', c: 17, e: 1000, en: 'caixa 1000' },
    { n: 'Parafuso metal/metal', c: 1, e: 1000, en: 'caixa 1000' },
    { n: 'Fita de papel', c: 1.5, e: 150, en: 'rolo 150 m' },
    { n: 'Massa para drywall', c: 0.5, e: 30, en: 'balde 30 kg' }
  ],
  forroTab: [
    { n: 'Chapa drywall ST', placa: 1 },
    { n: 'Perfil F530', c: 1.9, e: 3, en: 'barra 3 m' },
    { n: 'Tabica', c: 0.8, e: 3, en: 'barra 3 m' },
    { n: 'Regulador F530 + pendural', c: 1.2, e: 1, en: 'un' },
    { n: 'Parafuso placa 25 mm', c: 17, e: 1000, en: 'caixa 1000' },
    { n: 'Parafuso metal/metal', c: 1, e: 1000, en: 'caixa 1000' },
    { n: 'Fita de papel', c: 1.5, e: 150, en: 'rolo 150 m' },
    { n: 'Massa para drywall', c: 0.5, e: 30, en: 'balde 30 kg' }
  ],
  forroMont: [
    { n: 'Chapa drywall ST', placa: 1 },
    { n: 'Montante 48 mm', c: 1.8, e: 3, en: 'barra 3 m' },
    { n: 'Guia 48 mm', c: 0.8, e: 3, en: 'barra 3 m' },
    { n: 'Parafuso placa 25 mm', c: 17, e: 1000, en: 'caixa 1000' },
    { n: 'Parafuso metal/metal', c: 2, e: 1000, en: 'caixa 1000' },
    { n: 'Bucha + parafuso de fixação', c: 1.2, e: 1, en: 'un' },
    { n: 'Fita de papel', c: 1.5, e: 150, en: 'rolo 150 m' },
    { n: 'Massa para drywall', c: 0.5, e: 30, en: 'balde 30 kg' }
  ],
  parede: (chapa) => [
    { n: chapa, placa: 2 },
    { n: 'Montante 48 mm', c: 2.0, e: 3, en: 'barra 3 m' },
    { n: 'Guia 48 mm', c: 0.8, e: 3, en: 'barra 3 m' },
    { n: 'Parafuso placa 25 mm', c: 30, e: 1000, en: 'caixa 1000' },
    { n: 'Parafuso metal/metal', c: 2, e: 1000, en: 'caixa 1000' },
    { n: 'Bucha + parafuso de fixação', c: 1.2, e: 1, en: 'un' },
    { n: 'Fita de papel', c: 3, e: 150, en: 'rolo 150 m' },
    { n: 'Massa para drywall', c: 1, e: 30, en: 'balde 30 kg' }
  ],
  revest: [
    { n: 'Chapa drywall ST', placa: 1 },
    { n: 'Montante 48 mm', c: 1.8, e: 3, en: 'barra 3 m' },
    { n: 'Guia 48 mm', c: 0.8, e: 3, en: 'barra 3 m' },
    { n: 'Parafuso placa 25 mm', c: 17, e: 1000, en: 'caixa 1000' },
    { n: 'Parafuso metal/metal', c: 1, e: 1000, en: 'caixa 1000' },
    { n: 'Bucha + parafuso de fixação', c: 1.2, e: 1, en: 'un' },
    { n: 'Fita de papel', c: 1.5, e: 150, en: 'rolo 150 m' },
    { n: 'Massa para drywall', c: 0.5, e: 30, en: 'balde 30 kg' }
  ],
  plaquinha: [
    { n: 'Placa de gesso 60x60', area: 0.36 },
    { n: 'Arame galvanizado nº 18', c: 0.1, e: 1, en: 'kg' },
    { n: 'Sisal', c: 0.15, e: 1, en: 'kg' },
    { n: 'Gesso em pó', c: 1.5, e: 40, en: 'saco 40 kg' }
  ],
  colado: [
    { n: 'Placa de gesso 60x60', area: 0.36 },
    { n: 'Gesso cola', c: 2, e: 20, en: 'saco 20 kg' }
  ],
  pvc: [
    { n: 'Forro PVC (régua)', c: 1.1, e: 1, en: 'm²' },
    { n: 'Metalon / perfil de estrutura', c: 1.4, e: 6, en: 'barra 6 m' },
    { n: 'Rodaforro PVC', c: 0.8, e: 6, en: 'barra 6 m' },
    { n: 'Parafuso / grampo', c: 12, e: 100, en: 'pacote 100' }
  ],
  la: (n) => [{ n, c: 1.05, e: 1, en: 'm²' }]
};
M.forroAcust = M.forroDW.concat(M.la('Lã de vidro / rocha'));
M.paredeAcust = M.parede('Chapa drywall ST').concat(M.la('Lã de vidro / rocha'));

const CATS = ['Sistemas Plaquinha 60x60', 'Sistemas Drywall', 'Sistemas Forro PVC', 'Decorações', 'Meus Serviços Salvos'];

// preco = preço de referência por unidade (mão de obra + material). Ajuste na sua tabela.
const DEFAULT_SERVICES = [
  ['p1', 0, 'Forro Plaquinha 60x60 Liso', 'm²', 65, 0, M.plaquinha],
  ['p2', 0, 'Forro Plaquinha Decorado', 'm²', 80, 0, M.plaquinha],
  ['p3', 0, 'Forro Aramado Tabicado', 'm²', 75, 0, M.plaquinha],
  ['p4', 0, 'Forro Colado (Placa 60x60)', 'm²', 60, 0, M.colado],
  ['p5', 0, 'Forro Aramado (Gesso Liso)', 'm²', 70, 0, M.plaquinha],
  ['p6', 0, 'Fechamento de Beiral', 'm²', 85, 0, M.plaquinha],
  ['p7', 0, 'Revestimento de Parede', 'm²', 55, 0, []],
  ['p8', 0, 'Revestimento 3D', 'm²', 140, 0, []],
  ['p9', 0, 'Moldura de Gesso (Metro)', 'm', 25, 0, []],
  ['p10', 0, 'Sanca Aberta (Gesso)', 'm', 90, 0, []],
  ['p11', 0, 'Sanca Fechada (Gesso)', 'm', 75, 0, []],
  ['p12', 0, 'Cortineiro (Gesso)', 'm', 65, 0, []],
  ['d1', 1, 'Forro Drywall Liso (F530)', 'm²', 110, 1, M.forroDW],
  ['d2', 1, 'Forro Drywall Tabicado', 'm²', 120, 1, M.forroTab],
  ['d3', 1, 'Forro Estruturado (Montante)', 'm²', 125, 1, M.forroMont],
  ['d4', 1, 'Forro Drywall Acústico', 'm²', 150, 1, M.forroAcust],
  ['d5', 1, 'Parede Drywall Simples', 'm²', 130, 1, M.parede('Chapa drywall ST')],
  ['d6', 1, 'Parede Drywall Acústica', 'm²', 165, 1, M.paredeAcust],
  ['d7', 1, 'Parede Drywall RU (Umidade)', 'm²', 150, 1, M.parede('Chapa drywall RU (verde)')],
  ['d8', 1, 'Parede Drywall RF (Fogo)', 'm²', 160, 1, M.parede('Chapa drywall RF (rosa)')],
  ['d9', 1, 'Revestimento Drywall', 'm²', 95, 1, M.revest],
  ['d10', 1, 'Shaft', 'm²', 120, 1, M.revest],
  ['d11', 1, 'Closet / Prateleiras', 'm²', 180, 1, []],
  ['v1', 2, 'Forro PVC Branco Liso', 'm²', 65, 0, M.pvc],
  ['v2', 2, 'Forro PVC Branco Frisado', 'm²', 65, 0, M.pvc],
  ['v3', 2, 'Forro PVC Madeirado', 'm²', 80, 0, M.pvc],
  ['v4', 2, 'Forro PVC Decorado/3D', 'm²', 90, 0, M.pvc],
  ['v5', 2, 'Forro PVC Preto', 'm²', 80, 0, M.pvc],
  ['v6', 2, 'Forro PVC Térmico (Isopor/Manta)', 'm²', 95, 0, M.pvc.concat(M.la('Manta térmica / isopor'))],
  ['v7', 2, 'Revestimento Parede PVC', 'm²', 75, 0, M.pvc],
  ['v8', 2, 'Sanca de PVC (Metro)', 'm', 45, 0, []],
  ['x1', 3, 'Sanca Ilha', 'm', 110, 0, []],
  ['x2', 3, 'Sanca Invertida', 'm', 120, 0, []],
  ['x3', 3, 'Rasgo de Luz', 'm', 80, 0, []],
  ['x4', 3, 'Cortineiro Embutido', 'm', 85, 0, []],
  ['x5', 3, 'Cortineiro Sobreposto', 'm', 70, 0, []],
  ['x6', 3, 'Nicho Embutido', 'un', 250, 0, []],
  ['x7', 3, 'Painel de TV 3D', 'm²', 280, 0, []],
  ['x8', 3, 'Cabeceira 3D', 'm²', 260, 0, []],
  ['x9', 3, 'Boiserie', 'm²', 120, 0, []],
  ['x10', 3, 'Rodateto Decorado', 'm', 35, 0, []],
  ['u1', 4, 'Forro Drywall Tabicado (Placa RU)', 'm²', 135, 1, M.forroTab.map(m => m.placa ? { n: 'Chapa drywall RU (verde)', placa: 1 } : m)],
  ['u2', 4, 'Lã Pet', 'm²', 35, 0, M.la('Lã PET')],
  ['u3', 4, 'Linear', 'm', 60, 0, []],
  ['u4', 4, 'Reparo Forro PVC', 'm²', 50, 0, []],
  ['u5', 4, 'Parede Drywall Externa', 'm²', 190, 1, M.parede('Placa cimentícia / externa')],
  ['u6', 4, 'Lã De Rocha', 'm²', 45, 0, M.la('Lã de rocha')],
  ['u7', 4, 'Prateleiras em Drywall', 'm', 150, 0, []],
  ['u8', 4, 'Remoção Forro Drywall', 'm²', 25, 0, []],
  ['u9', 4, 'Lã de Vidro', 'm²', 40, 0, M.la('Lã de vidro')]
].map(([id, cat, nome, un, preco, chapa, mats]) => ({ id, cat, nome, un, preco, chapa: !!chapa, mats: JSON.parse(JSON.stringify(mats)) }));

const DEFAULT_MSG = `Olá, {cliente}! Tudo bem? 👋

Aqui é da *{empresa}*. Conforme conversamos, segue o resumo do seu orçamento:

{itens}

{desconto}💰 *Valor à vista: {total}*
{pagamento}

{observacoes}

Podemos agendar o início da obra? É só me dizer a melhor data para você.

Fico à disposição para qualquer dúvida. Obrigado pela confiança! 🤝
*{empresa}*`;

const DEFAULT_SETTINGS = {
  empresa: { nome: 'Dutra Drywall', slogan: 'Soluções em drywall, forros e gesso', tel: '', doc: '', end: '', insta: '', email: '', logo: '', cor: '#2b4d2f' },
  msg: DEFAULT_MSG,
  obs: 'Este orçamento inclui fornecimento de material e mão de obra especializada.',
  validade: 15,
  pagamento: '',
  pay: { pix: true, din: true, cartao: false, parc: 1 },
  marcaDagua: true,
  perda: 5
};
