/** Whose it is, small, on the pictures people take with them. */
const NAME = 'twitch.tv/mewleafs';
const DARK = '#1d3a2f';
const LIGHT = '#fffdf0';

/** How light a part of the picture is (0 to 255), and how much that changes in it. */
function look(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const { data } = c.getImageData(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  let [sum, squares] = [0, 0];
  for (let i = 0; i < data.length; i += 4) {
    const v = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    sum += v;
    squares += v * v;
  }
  const light = sum / (data.length / 4);
  return { light, busy: Math.sqrt(Math.max(0, squares / (data.length / 4) - light * light)) };
}

/**
 * Below, above the taskbar on a wide one: where the least is behind it. The first place is taken when
 * it is calm: the middle on a phone, that has its buttons in the corners; the left on a PC, the right
 * on a picture.
 */
export async function sign(canvas: HTMLCanvasElement) {
  await document.fonts.load('600 28px Signika', NAME);
  const c = canvas.getContext('2d')!;
  const { width, height } = canvas;
  const unit = Math.min(width, height) / 1000;
  const size = 28 * unit;
  const [tall, wide] = [height > width, width > height];
  c.save();
  c.resetTransform();
  c.font = `600 ${size}px Signika, sans-serif`;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const long = c.measureText(NAME).width;
  const edge = (tall ? 90 : 36) * unit;
  const [left, middle, right] = [edge, (width - long) / 2, width - long - edge];
  const y = height - (tall ? height * 0.035 : (wide ? 84 : 36) * unit);
  const spots = (tall ? [middle, left, right] : wide ? [left, right] : [right]).map((x) => ({ x, ...look(c, x, y - size, long, size * 1.3) }));
  const { x, light, busy } = spots.find((s) => s.busy < 8) ?? spots.reduce((a, b) => (b.busy < a.busy ? b : a));
  const dark = light > 125;
  if (busy > 25) {
    c.lineJoin = 'round';
    c.lineWidth = size * 0.3;
    c.strokeStyle = dark ? LIGHT : DARK;
    c.strokeText(NAME, x, y);
  } else c.globalAlpha = 0.7;
  c.fillStyle = dark ? DARK : LIGHT;
  c.fillText(NAME, x, y);
  c.restore();
}
