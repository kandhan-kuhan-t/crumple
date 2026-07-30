const FAMILY_TINTS = {
  paper: ['#ffffff42', '#00000016'],
  soft: ['#ffffff70', '#6f4f321c'],
  elastic: ['#ffffffa0', '#7b28632b'],
  glass: ['#ffffffc4', '#607ba13d'],
  organic: ['#fff8d94f', '#5945202d'],
  rigid: ['#ffffff47', '#1d253038'],
};

export function drawAnimationTexture(flight, { creases = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.max(512, Math.round(768 * flight.height / flight.width));
  const context = canvas.getContext('2d');
  const family = flight.treatment.family;
  const [highlight, shade] = FAMILY_TINTS[family] ?? FAMILY_TINTS.paper;

  context.fillStyle = flight.treatment.surface;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const wash = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  wash.addColorStop(0, highlight);
  wash.addColorStop(0.5, '#ffffff00');
  wash.addColorStop(1, shade);
  context.fillStyle = wash;
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (family === 'glass') {
    context.fillStyle = '#ffffff36';
    context.fillRect(24, 20, canvas.width - 48, 10);
    context.strokeStyle = '#ffffffa8';
    context.lineWidth = 5;
    context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  } else if (family === 'soft') {
    context.strokeStyle = '#ffffff36';
    context.lineWidth = 2;
    for (let y = 12; y < canvas.height; y += 18) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(canvas.width, y + 4);
      context.stroke();
    }
  } else if (family === 'elastic') {
    context.fillStyle = '#ffffff38';
    for (let x = 38; x < canvas.width; x += 92) {
      context.beginPath();
      context.arc(x, 34 + (x % 3) * 24, 13, 0, Math.PI * 2);
      context.fill();
    }
  } else if (family === 'organic') {
    context.fillStyle = '#654b2420';
    for (let x = 21; x < canvas.width; x += 47) {
      context.fillRect(x, (x * 7) % canvas.height, 3, 13);
    }
  } else if (family === 'rigid') {
    context.strokeStyle = '#ffffff2f';
    context.lineWidth = 2;
    for (let x = 0; x < canvas.width; x += 64) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, canvas.height);
      context.stroke();
    }
  }

  if (creases) {
    context.strokeStyle = family === 'glass' ? '#ffffff94' : '#6b625032';
    context.lineWidth = 3;
    context.setLineDash([12, 10]);
    context.beginPath();
    context.moveTo(canvas.width / 2, 0);
    context.lineTo(canvas.width / 2, canvas.height);
    context.moveTo(0, 0);
    context.lineTo(canvas.width / 2, canvas.height * 0.5);
    context.lineTo(canvas.width, 0);
    context.stroke();
    context.setLineDash([]);
  }

  context.fillStyle = '#24221d';
  context.font = '700 46px system-ui, sans-serif';
  context.fillText(flight.title.slice(0, 24), 48, 82, canvas.width - 96);
  context.globalAlpha = 0.72;
  context.font = '30px system-ui, sans-serif';
  context.fillText(flight.excerpt.slice(0, 80), 48, 142, canvas.width - 96);
  context.globalAlpha = 0.46;
  context.font = '600 20px system-ui, sans-serif';
  context.fillText(flight.treatment.label, 48, canvas.height - 42, canvas.width - 96);
  context.globalAlpha = 1;
  return canvas;
}
