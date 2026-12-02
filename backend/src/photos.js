const prisma = require('./prisma');

// Без sharp (например, процессор сервера не подходит под готовую сборку) сайт работает, фото хранятся как есть
let sharp = null;
try {
  sharp = require('sharp');
} catch (err) {
  console.error('Сжатие фото отключено:', err.message);
}

const WEBP = 'image/webp';
const FULL_SIDE = 1600;
const THUMB = { width: 640, height: 480 };

const toWebp = (image, quality) => image.webp({ quality, effort: 5 }).toBuffer();

// Большое фото: WebP 80%, не больше 1600 px по большей стороне
async function preparePhoto(photo) {
  if (!sharp) return photo;
  const image = sharp(photo.data).rotate().resize(FULL_SIDE, FULL_SIDE, { fit: 'inside', withoutEnlargement: true });
  const data = await toWebp(image, 80);
  return photo.type === WEBP && photo.data.length <= data.length ? photo : { data, type: WEBP };
}

// Превью 640×480 для карусели на странице номера
function thumbnail(data) {
  if (!sharp) return null;
  return toWebp(sharp(data).rotate().resize({ ...THUMB, fit: 'cover' }), 75);
}

// Уже загруженные фото переводим в WebP один раз
async function optimizeStoredPhotos() {
  if (!sharp) return;
  const photos = await prisma.roomPhoto.findMany({
    where: { OR: [{ thumb: null }, { NOT: { type: WEBP } }] },
    select: { id: true },
  });
  for (const { id } of photos) {
    const photo = await prisma.roomPhoto.findUnique({ where: { id }, select: { data: true, type: true } });
    const ready = await preparePhoto({ data: Buffer.from(photo.data), type: photo.type });
    await prisma.roomPhoto.update({ where: { id }, data: { ...ready, thumb: await thumbnail(ready.data) } });
  }
  const rooms = await prisma.room.findMany({
    where: { photoType: { not: null }, OR: [{ photoCompressed: false }, { NOT: { photoType: WEBP } }] },
    select: { id: true },
  });
  for (const { id } of rooms) {
    const room = await prisma.room.findUnique({ where: { id }, select: { photo: true, photoType: true } });
    const ready = await preparePhoto({ data: Buffer.from(room.photo), type: room.photoType });
    await prisma.room.update({ where: { id }, data: { photo: ready.data, photoType: ready.type, photoCompressed: true } });
  }
}

module.exports = { preparePhoto, thumbnail, optimizeStoredPhotos };
