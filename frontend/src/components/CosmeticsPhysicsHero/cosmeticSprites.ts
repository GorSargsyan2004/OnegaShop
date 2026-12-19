export type CosmeticKind =
  | 'lipstick'
  | 'lip-gloss'
  | 'lip-liner'
  | 'eyeshadow'
  | 'eyeliner'
  | 'cleanser'
  | 'toner'
  | 'serum'
  | 'mascara'
  | 'blush'
  | 'perfume'
  | 'brush'
  | 'nail-polish'
  | 'cream-jar';

export interface CosmeticSpec {
  kind: CosmeticKind;
  width: number;
  height: number;
  isCircle?: boolean;
  chamfer?: number;
  restitution: number;
  friction: number;
  density: number;
  category: string;
  label: {
    en: string;
    ru: string;
    arm: string;
  };
  categoryLabel: {
    en: string;
    ru: string;
    arm: string;
  };
}

export const COSMETIC_SPECS: CosmeticSpec[] = [
  {
    kind: 'lipstick',
    width: 38,
    height: 118,
    chamfer: 8,
    restitution: 0.48,
    friction: 0.35,
    density: 0.0022,
    category: 'Makeup',
    label: { en: 'Velvet Matte Lipstick', ru: 'Матовая помада', arm: 'Թավշյա շրթներկ' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'lip-gloss',
    width: 34,
    height: 120,
    chamfer: 9,
    restitution: 0.5,
    friction: 0.3,
    density: 0.002,
    category: 'Makeup',
    label: { en: 'Silk Lip Gloss', ru: 'Блеск для губ', arm: 'Շուրթերի փայլ' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'lip-liner',
    width: 16,
    height: 140,
    chamfer: 6,
    restitution: 0.55,
    friction: 0.3,
    density: 0.0014,
    category: 'Makeup',
    label: { en: 'Precision Lip Liner', ru: 'Карандаш для губ', arm: 'Շուրթերի մատիտ' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'eyeshadow',
    width: 110,
    height: 92,
    chamfer: 14,
    restitution: 0.38,
    friction: 0.45,
    density: 0.0026,
    category: 'Makeup',
    label: { en: 'Atelier Eyeshadow Quad', ru: 'Палетка теней', arm: 'Ստվերաներկի պալետ' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'eyeliner',
    width: 16,
    height: 142,
    chamfer: 6,
    restitution: 0.55,
    friction: 0.28,
    density: 0.0014,
    category: 'Makeup',
    label: { en: 'Satin Eyeliner Pen', ru: 'Подводка для глаз', arm: 'Աչքի սուրմա' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'cleanser',
    width: 62,
    height: 140,
    chamfer: 14,
    restitution: 0.36,
    friction: 0.42,
    density: 0.0028,
    category: 'Care',
    label: { en: 'Botanical Foam Cleanser', ru: 'Пенка для умывания', arm: 'Մաքրող միջոց' },
    categoryLabel: { en: 'Shop Skincare', ru: 'Уход', arm: 'Խնամք' },
  },
  {
    kind: 'toner',
    width: 54,
    height: 144,
    chamfer: 12,
    restitution: 0.36,
    friction: 0.4,
    density: 0.0028,
    category: 'Care',
    label: { en: 'Rose Hydrating Toner', ru: 'Увлажняющий тонер', arm: 'Խոնավեցնող տոներ' },
    categoryLabel: { en: 'Shop Skincare', ru: 'Уход', arm: 'Խնամք' },
  },
  {
    kind: 'serum',
    width: 50,
    height: 120,
    chamfer: 12,
    restitution: 0.42,
    friction: 0.38,
    density: 0.0024,
    category: 'Care',
    label: { en: 'Glow Vitamin C Serum', ru: 'Сыворотка с витамином C', arm: 'Վիտամին C շիճուկ' },
    categoryLabel: { en: 'Shop Skincare', ru: 'Уход', arm: 'Խնամք' },
  },
  {
    kind: 'mascara',
    width: 28,
    height: 128,
    chamfer: 8,
    restitution: 0.48,
    friction: 0.32,
    density: 0.002,
    category: 'Makeup',
    label: { en: 'Sculpt Volume Mascara', ru: 'Тушь для ресниц', arm: 'Թարթչաներկ' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'blush',
    width: 86,
    height: 86,
    isCircle: true,
    restitution: 0.44,
    friction: 0.38,
    density: 0.0023,
    category: 'Makeup',
    label: { en: 'Silk Rose Blush', ru: 'Шелковые румяна', arm: 'Մետաքսյա կարմրաներկ' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'perfume',
    width: 78,
    height: 112,
    chamfer: 14,
    restitution: 0.34,
    friction: 0.45,
    density: 0.0032,
    category: 'Fragrance',
    label: { en: 'Eau de Parfum Flacon', ru: 'Парфюмерная вода', arm: 'Օծանելիք' },
    categoryLabel: { en: 'Shop Fragrance', ru: 'Парфюмерия', arm: 'Օծանելիք' },
  },
  {
    kind: 'brush',
    width: 38,
    height: 148,
    chamfer: 10,
    restitution: 0.52,
    friction: 0.32,
    density: 0.0015,
    category: 'Makeup',
    label: { en: 'Silk Powder Brush', ru: 'Кисть для пудры', arm: 'Դիմափոշու վրձին' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'nail-polish',
    width: 52,
    height: 106,
    chamfer: 10,
    restitution: 0.4,
    friction: 0.42,
    density: 0.0026,
    category: 'Makeup',
    label: { en: 'Glossy Nail Lacquer', ru: 'Лак для ногтей', arm: 'Եղունգների լաք' },
    categoryLabel: { en: 'Shop Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' },
  },
  {
    kind: 'cream-jar',
    width: 82,
    height: 70,
    chamfer: 14,
    restitution: 0.35,
    friction: 0.48,
    density: 0.003,
    category: 'Care',
    label: { en: 'Velvet Night Cream', ru: 'Ночной крем', arm: 'Գիշերային քսուք' },
    categoryLabel: { en: 'Shop Skincare', ru: 'Уход', arm: 'Խնամք' },
  },
];

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCosmetic(ctx: CanvasRenderingContext2D, spec: CosmeticSpec) {
  const { width: w, height: h, kind } = spec;
  const cx = w / 2;

  switch (kind) {
    case 'lipstick': {
      // Sculpted satin crimson/coral bullet at top
      const bulletW = w * 0.56;
      const bulletX = cx - bulletW / 2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bulletX, 34);
      ctx.lineTo(bulletX, 12);
      ctx.quadraticCurveTo(bulletX + bulletW * 0.25, 1, bulletX + bulletW, 18);
      ctx.lineTo(bulletX + bulletW, 34);
      ctx.closePath();
      const bulletGrad = ctx.createLinearGradient(bulletX, 0, bulletX + bulletW, 0);
      bulletGrad.addColorStop(0, '#B93846');
      bulletGrad.addColorStop(0.45, '#E35B66');
      bulletGrad.addColorStop(0.75, '#F27D7B');
      bulletGrad.addColorStop(1, '#9E2A38');
      ctx.fillStyle = bulletGrad;
      ctx.fill();

      // Angled top facet highlight
      ctx.beginPath();
      ctx.ellipse(cx + 1, 12, bulletW * 0.34, 4.5, 0.38, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 215, 218, 0.45)';
      ctx.fill();
      ctx.restore();

      // Champagne gold inner collar
      const collarW = w * 0.72;
      const collarGrad = ctx.createLinearGradient(cx - collarW / 2, 0, cx + collarW / 2, 0);
      collarGrad.addColorStop(0, '#C7A074');
      collarGrad.addColorStop(0.35, '#F6E2C4');
      collarGrad.addColorStop(0.65, '#DFB98A');
      collarGrad.addColorStop(1, '#9D754A');
      roundRectPath(ctx, cx - collarW / 2, 32, collarW, 24, 3);
      ctx.fillStyle = collarGrad;
      ctx.fill();

      // Rose-gold/ivory lacquered lower barrel
      const baseGrad = ctx.createLinearGradient(2, 0, w - 2, 0);
      baseGrad.addColorStop(0, '#2B2327');
      baseGrad.addColorStop(0.3, '#4B3E44');
      baseGrad.addColorStop(0.55, '#352B30');
      baseGrad.addColorStop(1, '#1A1417');
      roundRectPath(ctx, 2, 54, w - 4, h - 56, 7);
      ctx.fillStyle = baseGrad;
      ctx.fill();

      // Gold accent band
      ctx.fillStyle = collarGrad;
      ctx.fillRect(2, 58, w - 4, 4);

      // Specular glass sheen
      roundRectPath(ctx, 7, 66, 5, h - 76, 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fill();
      break;
    }

    case 'lip-gloss': {
      // Rose-gold glossy cap
      const capGrad = ctx.createLinearGradient(3, 0, w - 3, 0);
      capGrad.addColorStop(0, '#C58A7E');
      capGrad.addColorStop(0.35, '#F8D5CC');
      capGrad.addColorStop(0.7, '#E0A195');
      capGrad.addColorStop(1, '#9A6358');
      roundRectPath(ctx, 3, 2, w - 6, 40, 8);
      ctx.fillStyle = capGrad;
      ctx.fill();

      // Clear acrylic tube shell
      roundRectPath(ctx, 2, 42, w - 4, h - 44, 8);
      ctx.fillStyle = 'rgba(255, 248, 246, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 172, 165, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Gloss liquid interior
      const glossGrad = ctx.createLinearGradient(6, 46, w - 6, h - 8);
      glossGrad.addColorStop(0, '#F6A5A0');
      glossGrad.addColorStop(0.5, '#EC7E82');
      glossGrad.addColorStop(1, '#D65C6B');
      roundRectPath(ctx, 6, 47, w - 12, h - 56, 5);
      ctx.fillStyle = glossGrad;
      ctx.fill();

      // Subtle inner wand stem
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(cx - 1.5, 47, 3, h - 72);

      // Vertical crystal highlight
      roundRectPath(ctx, 8, 52, 4, h - 66, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();
      break;
    }

    case 'lip-liner': {
      // Sharpened wood cone at top
      ctx.beginPath();
      ctx.moveTo(cx, 2);
      ctx.lineTo(w - 2, 26);
      ctx.lineTo(2, 26);
      ctx.closePath();
      ctx.fillStyle = '#E8C9A8';
      ctx.fill();

      // Colored lip liner tip
      ctx.beginPath();
      ctx.moveTo(cx, 2);
      ctx.lineTo(cx + 3.2, 11);
      ctx.lineTo(cx - 3.2, 11);
      ctx.closePath();
      ctx.fillStyle = '#C95A68';
      ctx.fill();

      // Matte rose pencil shaft
      const shaftGrad = ctx.createLinearGradient(2, 0, w - 2, 0);
      shaftGrad.addColorStop(0, '#B9646F');
      shaftGrad.addColorStop(0.4, '#E8929A');
      shaftGrad.addColorStop(1, '#944753');
      roundRectPath(ctx, 2, 25, w - 4, h - 38, 2);
      ctx.fillStyle = shaftGrad;
      ctx.fill();

      // Gold end cap
      const tipGrad = ctx.createLinearGradient(2, 0, w - 2, 0);
      tipGrad.addColorStop(0, '#C7A074');
      tipGrad.addColorStop(0.4, '#F7E3C6');
      tipGrad.addColorStop(1, '#9B754B');
      roundRectPath(ctx, 2, h - 15, w - 4, 13, 4);
      ctx.fillStyle = tipGrad;
      ctx.fill();
      break;
    }

    case 'eyeliner': {
      // Fine felt-tip nib
      ctx.beginPath();
      ctx.moveTo(cx, 2);
      ctx.lineTo(cx + 3.5, 22);
      ctx.lineTo(cx - 3.5, 22);
      ctx.closePath();
      ctx.fillStyle = '#141216';
      ctx.fill();

      // Tapered collar
      ctx.beginPath();
      ctx.moveTo(cx - 4, 21);
      ctx.lineTo(cx + 4, 21);
      ctx.lineTo(w - 2, 34);
      ctx.lineTo(2, 34);
      ctx.closePath();
      ctx.fillStyle = '#D9B684';
      ctx.fill();

      // Sleek obsidian pen body
      const penGrad = ctx.createLinearGradient(2, 0, w - 2, 0);
      penGrad.addColorStop(0, '#18161B');
      penGrad.addColorStop(0.4, '#3D3742');
      penGrad.addColorStop(1, '#110F14');
      roundRectPath(ctx, 2, 33, w - 4, h - 35, 5);
      ctx.fillStyle = penGrad;
      ctx.fill();

      // Gold micro-rings
      ctx.fillStyle = '#E8C99B';
      ctx.fillRect(2, 46, w - 4, 3);
      ctx.fillRect(2, h - 14, w - 4, 2.5);
      break;
    }

    case 'eyeshadow': {
      // Luxury pearl-champagne compact outer case
      const caseGrad = ctx.createLinearGradient(0, 0, w, h);
      caseGrad.addColorStop(0, '#FFFDF9');
      caseGrad.addColorStop(0.5, '#F4EAE2');
      caseGrad.addColorStop(1, '#E3CFC2');
      roundRectPath(ctx, 2, 2, w - 4, h - 4, 14);
      ctx.fillStyle = caseGrad;
      ctx.fill();
      ctx.strokeStyle = '#D4B18C';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner recessed tray
      roundRectPath(ctx, 10, 10, w - 20, h - 20, 8);
      ctx.fillStyle = '#EFE3DA';
      ctx.fill();

      // 4 coordinated eyeshadow pans (2x2 quad)
      const shades = [
        ['#F6DEC9', '#E6B89C'], // Champagne shimmer
        ['#F0B7B3', '#D98684'], // Rose quartz
        ['#D68C76', '#B36552'], // Terracotta
        ['#8D6270', '#5E3A47'], // Velvet plum
      ];
      const pad = 15;
      const gap = 8;
      const panW = (w - pad * 2 - gap) / 2;
      const panH = (h - pad * 2 - gap) / 2;

      shades.forEach(([c1, c2], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const px = pad + col * (panW + gap);
        const py = pad + row * (panH + gap);
        const panGrad = ctx.createLinearGradient(px, py, px + panW, py + panH);
        panGrad.addColorStop(0, c1);
        panGrad.addColorStop(1, c2);
        roundRectPath(ctx, px, py, panW, panH, 5);
        ctx.fillStyle = panGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(180, 142, 108, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Subtle shimmer glint
        ctx.beginPath();
        ctx.arc(px + panW * 0.3, py + panH * 0.3, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      });
      break;
    }

    case 'cleanser': {
      // Pump dispenser nozzle
      roundRectPath(ctx, cx - 5, 10, 10, 14, 3);
      ctx.fillStyle = '#F6F0EA';
      ctx.fill();
      roundRectPath(ctx, cx - 8, 4, 24, 8, 4);
      ctx.fillStyle = '#FFFDFB';
      ctx.fill();
      ctx.strokeStyle = '#D7C4B4';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Gold pump collar
      const collarGrad = ctx.createLinearGradient(cx - 12, 0, cx + 12, 0);
      collarGrad.addColorStop(0, '#C7A074');
      collarGrad.addColorStop(0.45, '#F8E7CE');
      collarGrad.addColorStop(1, '#9E784E');
      roundRectPath(ctx, cx - 12, 22, 24, 14, 4);
      ctx.fillStyle = collarGrad;
      ctx.fill();

      // Frosted pearl-sage bottle body
      const bottleGrad = ctx.createLinearGradient(4, 36, w - 4, 36);
      bottleGrad.addColorStop(0, '#DDE7DF');
      bottleGrad.addColorStop(0.35, '#F5FAF6');
      bottleGrad.addColorStop(0.75, '#E4EFE7');
      bottleGrad.addColorStop(1, '#C6D6CB');
      roundRectPath(ctx, 4, 36, w - 8, h - 40, 14);
      ctx.fillStyle = bottleGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(176, 196, 182, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Minimalist cream label
      roundRectPath(ctx, 10, 56, w - 20, 56, 5);
      ctx.fillStyle = 'rgba(255, 253, 249, 0.92)';
      ctx.fill();
      ctx.fillStyle = '#4A3F3A';
      ctx.font = '600 8px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ONEGA', cx, 75);
      ctx.fillStyle = '#A97C6D';
      ctx.font = '500 6.5px sans-serif';
      ctx.fillText('CLEANSER', cx, 88);
      ctx.fillStyle = '#D9B684';
      ctx.fillRect(cx - 10, 95, 20, 1.5);

      // Glass highlight
      roundRectPath(ctx, 9, 44, 4, h - 56, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fill();
      break;
    }

    case 'toner': {
      // Ribbed gold cap
      const capGrad = ctx.createLinearGradient(cx - 11, 0, cx + 11, 0);
      capGrad.addColorStop(0, '#C59E72');
      capGrad.addColorStop(0.4, '#F9E8CF');
      capGrad.addColorStop(1, '#9C754B');
      roundRectPath(ctx, cx - 11, 3, 22, 22, 5);
      ctx.fillStyle = capGrad;
      ctx.fill();

      // Bottle shoulder + tall frosted rose glass body
      const glassGrad = ctx.createLinearGradient(4, 0, w - 4, 0);
      glassGrad.addColorStop(0, '#F3D6D2');
      glassGrad.addColorStop(0.35, '#FFF2F0');
      glassGrad.addColorStop(0.7, '#F7DDD9');
      glassGrad.addColorStop(1, '#DFB6B0');
      roundRectPath(ctx, 4, 26, w - 8, h - 30, 13);
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 168, 162, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Liquid meniscus line inside
      ctx.beginPath();
      ctx.moveTo(8, 44);
      ctx.quadraticCurveTo(cx, 49, w - 8, 44);
      ctx.strokeStyle = 'rgba(232, 122, 106, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      roundRectPath(ctx, 9, 60, w - 18, 52, 4);
      ctx.fillStyle = 'rgba(255, 253, 251, 0.9)';
      ctx.fill();
      ctx.fillStyle = '#4A3835';
      ctx.font = '600 7.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ONEGA', cx, 78);
      ctx.fillStyle = '#D47266';
      ctx.font = '500 6.5px sans-serif';
      ctx.fillText('ROSE TONER', cx, 91);

      // Specular glass highlight
      roundRectPath(ctx, 8, 34, 4, h - 46, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fill();
      break;
    }

    case 'serum': {
      // Dropper bulb
      roundRectPath(ctx, cx - 6, 3, 12, 18, 6);
      ctx.fillStyle = '#FBF7F2';
      ctx.fill();
      ctx.strokeStyle = '#DAC7B6';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Gold pipette collar
      const collarGrad = ctx.createLinearGradient(cx - 10, 0, cx + 10, 0);
      collarGrad.addColorStop(0, '#C59E72');
      collarGrad.addColorStop(0.45, '#F8E7CE');
      collarGrad.addColorStop(1, '#9B754B');
      roundRectPath(ctx, cx - 10, 20, 20, 14, 3);
      ctx.fillStyle = collarGrad;
      ctx.fill();

      // Warm honey-amber glass body
      const amberGrad = ctx.createLinearGradient(4, 34, w - 4, 34);
      amberGrad.addColorStop(0, '#D48F57');
      amberGrad.addColorStop(0.35, '#F6C68E');
      amberGrad.addColorStop(0.7, '#E3A468');
      amberGrad.addColorStop(1, '#B36F3B');
      roundRectPath(ctx, 4, 34, w - 8, h - 38, 12);
      ctx.fillStyle = amberGrad;
      ctx.fill();

      // Label
      roundRectPath(ctx, 8, 54, w - 16, 44, 4);
      ctx.fillStyle = 'rgba(255, 252, 246, 0.94)';
      ctx.fill();
      ctx.fillStyle = '#3E2E22';
      ctx.font = '600 7.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ONEGA', cx, 71);
      ctx.fillStyle = '#C4793B';
      ctx.font = '600 6.5px sans-serif';
      ctx.fillText('VIT C SERUM', cx, 83);

      // Highlight
      roundRectPath(ctx, 8, 40, 3.5, h - 50, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fill();
      break;
    }

    case 'mascara': {
      // Rose-gold sculpted cap
      const capGrad = ctx.createLinearGradient(3, 0, w - 3, 0);
      capGrad.addColorStop(0, '#BD8B7C');
      capGrad.addColorStop(0.4, '#F7DDD4');
      capGrad.addColorStop(1, '#8D5E52');
      roundRectPath(ctx, 3, 2, w - 6, 44, 7);
      ctx.fillStyle = capGrad;
      ctx.fill();

      // Deep plum-obsidian tube
      const tubeGrad = ctx.createLinearGradient(2, 0, w - 2, 0);
      tubeGrad.addColorStop(0, '#231924');
      tubeGrad.addColorStop(0.38, '#4E3B50');
      tubeGrad.addColorStop(1, '#181119');
      roundRectPath(ctx, 2, 46, w - 4, h - 48, 7);
      ctx.fillStyle = tubeGrad;
      ctx.fill();

      // Gold detail line
      ctx.fillStyle = '#E6C397';
      ctx.fillRect(2, 46, w - 4, 3);

      // Highlight
      roundRectPath(ctx, 6, 54, 3.5, h - 64, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();
      break;
    }

    case 'blush': {
      const r = w / 2 - 2;
      // Outer rose-gold metallic compact ring
      const outerGrad = ctx.createLinearGradient(0, 0, w, h);
      outerGrad.addColorStop(0, '#F7E1CA');
      outerGrad.addColorStop(0.45, '#DFB48E');
      outerGrad.addColorStop(1, '#B38464');
      ctx.beginPath();
      ctx.arc(cx, h / 2, r, 0, Math.PI * 2);
      ctx.fillStyle = outerGrad;
      ctx.fill();

      // Cream inner bezel
      ctx.beginPath();
      ctx.arc(cx, h / 2, r - 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FAF4EE';
      ctx.fill();

      // Pressed rose-coral blush powder
      const blushGrad = ctx.createRadialGradient(
        cx - 6,
        h / 2 - 6,
        4,
        cx,
        h / 2,
        r - 10,
      );
      blushGrad.addColorStop(0, '#F8B2A8');
      blushGrad.addColorStop(0.65, '#E6837A');
      blushGrad.addColorStop(1, '#C9615C');
      ctx.beginPath();
      ctx.arc(cx, h / 2, r - 10, 0, Math.PI * 2);
      ctx.fillStyle = blushGrad;
      ctx.fill();

      // Delicate embossed silk arcs on powder
      ctx.strokeStyle = 'rgba(255, 232, 228, 0.35)';
      ctx.lineWidth = 1.2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(cx, h / 2 + i * 8, r - 20, -0.6, 0.6);
        ctx.stroke();
      }

      // Specular glass arc
      ctx.beginPath();
      ctx.arc(cx, h / 2, r - 12, Math.PI * 1.15, Math.PI * 1.6);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }

    case 'perfume': {
      // Crystal faceted cap
      const capGrad = ctx.createLinearGradient(cx - 14, 3, cx + 14, 24);
      capGrad.addColorStop(0, '#FFFFFF');
      capGrad.addColorStop(0.5, '#F3E7DC');
      capGrad.addColorStop(1, '#D8C0AA');
      roundRectPath(ctx, cx - 14, 3, 28, 22, 6);
      ctx.fillStyle = capGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 140, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Gold atomizer neck
      const neckGrad = ctx.createLinearGradient(cx - 9, 0, cx + 9, 0);
      neckGrad.addColorStop(0, '#B99266');
      neckGrad.addColorStop(0.45, '#F8E7CE');
      neckGrad.addColorStop(1, '#987046');
      roundRectPath(ctx, cx - 9, 25, 18, 12, 2);
      ctx.fillStyle = neckGrad;
      ctx.fill();

      // Heavy glass crystal flacon
      roundRectPath(ctx, 4, 37, w - 8, h - 41, 14);
      ctx.fillStyle = 'rgba(255, 251, 247, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 140, 0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Golden champagne perfume liquid inside
      const liqGrad = ctx.createLinearGradient(10, 46, w - 10, h - 10);
      liqGrad.addColorStop(0, '#FBE6C9');
      liqGrad.addColorStop(0.55, '#F3C8A4');
      liqGrad.addColorStop(1, '#E4A88B');
      roundRectPath(ctx, 10, 47, w - 20, h - 57, 9);
      ctx.fillStyle = liqGrad;
      ctx.fill();

      // Minimalist white center plaque
      roundRectPath(ctx, 16, 58, w - 32, 34, 4);
      ctx.fillStyle = 'rgba(255, 253, 250, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 140, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#3B2D2A';
      ctx.font = '600 8px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ONEGA', cx, 73);
      ctx.fillStyle = '#B47968';
      ctx.font = '500 6px sans-serif';
      ctx.fillText('PARFUM', cx, 84);

      // Left glass bevel shine
      roundRectPath(ctx, 9, 43, 4, h - 54, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fill();
      break;
    }

    case 'brush': {
      // Soft tapered dome bristles
      const bristleGrad = ctx.createLinearGradient(cx, 3, cx, 44);
      bristleGrad.addColorStop(0, '#FFF8F4');
      bristleGrad.addColorStop(0.45, '#F2C5BC');
      bristleGrad.addColorStop(1, '#8D5B57');
      ctx.beginPath();
      ctx.moveTo(cx - 10, 44);
      ctx.quadraticCurveTo(cx - 18, 12, cx, 3);
      ctx.quadraticCurveTo(cx + 18, 12, cx + 10, 44);
      ctx.closePath();
      ctx.fillStyle = bristleGrad;
      ctx.fill();

      // Subtle bristle texture lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      for (let dx = -6; dx <= 6; dx += 4) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * 0.6, 40);
        ctx.quadraticCurveTo(cx + dx * 1.1, 22, cx + dx * 0.4, 9);
        ctx.stroke();
      }

      // Rose-gold metal ferrule
      const ferruleGrad = ctx.createLinearGradient(cx - 9, 0, cx + 9, 0);
      ferruleGrad.addColorStop(0, '#B98476');
      ferruleGrad.addColorStop(0.4, '#F9DDD3');
      ferruleGrad.addColorStop(1, '#8D5B50');
      roundRectPath(ctx, cx - 9, 43, 18, 28, 3);
      ctx.fillStyle = ferruleGrad;
      ctx.fill();

      // Sculpted pearl-nude tapered handle
      const handleGrad = ctx.createLinearGradient(cx - 7, 0, cx + 7, 0);
      handleGrad.addColorStop(0, '#D7BCB3');
      handleGrad.addColorStop(0.4, '#FFF8F5');
      handleGrad.addColorStop(1, '#BE9E94');
      ctx.beginPath();
      ctx.moveTo(cx - 8, 70);
      ctx.lineTo(cx + 8, 70);
      ctx.lineTo(cx + 5, h - 8);
      ctx.quadraticCurveTo(cx, h - 1, cx - 5, h - 8);
      ctx.closePath();
      ctx.fillStyle = handleGrad;
      ctx.fill();
      break;
    }

    case 'nail-polish': {
      // Tall glossy cap
      const capGrad = ctx.createLinearGradient(cx - 9, 0, cx + 9, 0);
      capGrad.addColorStop(0, '#292024');
      capGrad.addColorStop(0.4, '#524249');
      capGrad.addColorStop(1, '#1A1316');
      roundRectPath(ctx, cx - 9, 3, 18, 42, 5);
      ctx.fillStyle = capGrad;
      ctx.fill();

      // Gold ring at base of cap
      ctx.fillStyle = '#E6C397';
      ctx.fillRect(cx - 9, 42, 18, 3);

      // Thick glass square bottle
      roundRectPath(ctx, 4, 46, w - 8, h - 50, 10);
      ctx.fillStyle = 'rgba(255, 251, 249, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(210, 175, 168, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Coral-rose nail lacquer fill
      const lacqGrad = ctx.createLinearGradient(8, 52, w - 8, h - 8);
      lacqGrad.addColorStop(0, '#F38A81');
      lacqGrad.addColorStop(0.55, '#DF5E62');
      lacqGrad.addColorStop(1, '#B33B46');
      roundRectPath(ctx, 9, 52, w - 18, h - 62, 6);
      ctx.fillStyle = lacqGrad;
      ctx.fill();

      // Specular glass streak
      roundRectPath(ctx, 12, 56, 4.5, h - 72, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();
      break;
    }

    case 'cream-jar': {
      // Metallic champagne-gold screw lid
      const lidGrad = ctx.createLinearGradient(6, 0, w - 6, 0);
      lidGrad.addColorStop(0, '#C59E72');
      lidGrad.addColorStop(0.35, '#FAEAD2');
      lidGrad.addColorStop(0.7, '#DFB98A');
      lidGrad.addColorStop(1, '#9E774C');
      roundRectPath(ctx, 6, 4, w - 12, 20, 7);
      ctx.fillStyle = lidGrad;
      ctx.fill();

      // Frosted porcelain heavy jar base
      const jarGrad = ctx.createLinearGradient(3, 24, w - 3, 24);
      jarGrad.addColorStop(0, '#EFE4DC');
      jarGrad.addColorStop(0.35, '#FFFDFB');
      jarGrad.addColorStop(0.72, '#F7ECE5');
      jarGrad.addColorStop(1, '#DECAC0');
      roundRectPath(ctx, 3, 24, w - 6, h - 28, 13);
      ctx.fillStyle = jarGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 140, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Minimalist typography on jar
      ctx.fillStyle = '#3B2D2A';
      ctx.font = '600 8.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ONEGA', cx, 44);
      ctx.fillStyle = '#B87467';
      ctx.font = '500 6.5px sans-serif';
      ctx.fillText('NIGHT CREAM', cx, 55);
      break;
    }
  }
}

export function createCosmeticSpriteMap(scale = 2): Map<CosmeticKind, HTMLCanvasElement> {
  const sprites = new Map<CosmeticKind, HTMLCanvasElement>();
  for (const spec of COSMETIC_SPECS) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(spec.width * scale);
    canvas.height = Math.ceil(spec.height * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(scale, scale);
      drawCosmetic(ctx, spec);
    }
    sprites.set(spec.kind, canvas);
  }
  return sprites;
}
