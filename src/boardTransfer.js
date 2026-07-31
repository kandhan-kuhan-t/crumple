const encoder = new TextEncoder();
const decoder = new TextDecoder();
const ARCHIVE_NAME = 'crumple-board.json';
const LEGACY_ARCHIVE_NAME = 'stickstick-board.json';
const ZIP_LOCAL = 0x04034b50;
const ZIP_CENTRAL = 0x02014b50;
const ZIP_END = 0x06054b50;

const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const write16 = (view, offset, value) => view.setUint16(offset, value, true);
const write32 = (view, offset, value) => view.setUint32(offset, value, true);

export const boardBackup = ({ canvases, selectedCanvas }) => ({
  format: 'crumple-board',
  version: 1,
  exportedAt: new Date().toISOString(),
  board: { canvases, selectedCanvas },
});

export const createBoardArchive = (board) => {
  const source = encoder.encode(JSON.stringify(boardBackup(board)));
  const name = encoder.encode(ARCHIVE_NAME);
  const crc = crc32(source);
  const localSize = 30 + name.length + source.length;
  const centralSize = 46 + name.length;
  const bytes = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(bytes.buffer);

  write32(view, 0, ZIP_LOCAL); write16(view, 4, 20); write16(view, 8, 0);
  write32(view, 14, crc); write32(view, 18, source.length); write32(view, 22, source.length);
  write16(view, 26, name.length); bytes.set(name, 30); bytes.set(source, 30 + name.length);

  const central = localSize;
  write32(view, central, ZIP_CENTRAL); write16(view, central + 4, 20); write16(view, central + 6, 20);
  write16(view, central + 10, 0); write32(view, central + 16, crc);
  write32(view, central + 20, source.length); write32(view, central + 24, source.length);
  write16(view, central + 28, name.length); write32(view, central + 42, 0); bytes.set(name, central + 46);

  const end = central + centralSize;
  write32(view, end, ZIP_END); write16(view, end + 8, 1); write16(view, end + 10, 1);
  write32(view, end + 12, centralSize); write32(view, end + 16, central);
  return bytes;
};

const isTheme = (theme) => theme && typeof theme === 'object';
const isNote = (note) => note && typeof note.id === 'string' && typeof note.content === 'string'
  && typeof note.color === 'string' && Number.isFinite(note.x) && Number.isFinite(note.y)
  && typeof note.pinned === 'boolean';

export const parseBoardBackup = (value) => {
  if (!['crumple-board', 'stickstick-board'].includes(value?.format) || value.version !== 1) throw new Error('This is not a Crumple backup.');
  const { board } = value;
  if (!board || !Array.isArray(board.canvases) || !board.canvases.length || typeof board.selectedCanvas !== 'string') {
    throw new Error('The backup does not contain a valid board.');
  }
  const valid = board.canvases.every((canvas) => (
    canvas && typeof canvas.id === 'string' && typeof canvas.name === 'string' && isTheme(canvas.theme)
    && Array.isArray(canvas.notes) && canvas.notes.every(isNote)
  ));
  if (!valid || !board.canvases.some((canvas) => canvas.id === board.selectedCanvas)) {
    throw new Error('The backup contains invalid canvas data.');
  }
  return board;
};

export const readBoardArchive = (input) => {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 65557); offset -= 1) {
    if (view.getUint32(offset, true) === ZIP_END) { end = offset; break; }
  }
  if (end < 0 || view.getUint16(end + 10, true) !== 1) throw new Error('The ZIP must contain one Crumple backup file.');
  const central = view.getUint32(end + 16, true);
  if (view.getUint32(central, true) !== ZIP_CENTRAL) throw new Error('The ZIP directory is invalid.');
  const method = view.getUint16(central + 10, true);
  const size = view.getUint32(central + 24, true);
  const local = view.getUint32(central + 42, true);
  const nameLength = view.getUint16(central + 28, true);
  const archiveName = decoder.decode(bytes.slice(central + 46, central + 46 + nameLength));
  if (method !== 0 || ![ARCHIVE_NAME, LEGACY_ARCHIVE_NAME].includes(archiveName) || view.getUint32(local, true) !== ZIP_LOCAL) {
    throw new Error('The ZIP must be an uncompressed Crumple backup.');
  }
  const localNameLength = view.getUint16(local + 26, true);
  const extraLength = view.getUint16(local + 28, true);
  const data = bytes.slice(local + 30 + localNameLength + extraLength, local + 30 + localNameLength + extraLength + size);
  if (data.length !== size || crc32(data) !== view.getUint32(central + 16, true)) throw new Error('The backup file is corrupted.');
  try {
    return parseBoardBackup(JSON.parse(decoder.decode(data)));
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('The backup JSON is invalid.');
    throw error;
  }
};
