const sharp = require('sharp');
const prisma = require('./prisma');

const FULL_SIDE = 1600;
const THUMB = { width: 640, height: 480 };

const toJpeg = (image, quality) => image.flatten({ background: '#fff' }).jpeg({ quality, mozjpeg: true }).toBuffer();

// Большое фото: не больше 1600 px по большей стороне, JPEG 80%
async function compress(data) {
  const image = sharp(data).rotate().resize(FULL_SIDE, FULL_SIDE, { fit: 'inside', withoutEnlargement: true });
  const out = await toJpeg(image, 80);
  return out.length < data.length ? out : data;
}

// Превью 640×480 для галереи на странице номера
function thumbnail(data) {
  return toJpeg(sharp(data).rotate().resize({ ...THUMB, fit: 'cover' }), 75);
}

async function preparePhoto(photo) {
  const data = await compress(photo.data);
  return { data, type: data === photo.data ? photo.type : 'image/jpeg' };
}

// Фото, загруженные до появления сжатия: сжимаем и делаем превью один раз
async function optimizeStoredPhotos() {
  const photos = await prisma.roomPhoto.findMany({ where: { thumb: null }, select: { id: true } });
  for (const { id } of photos) {
    const photo = await prisma.roomPhoto.findUnique({ where: { id }, select: { data: true, type: true } });
    const ready = await preparePhoto({ data: Buffer.from(photo.data), type: photo.type });
    await prisma.roomPhoto.update({ where: { id }, data: { ...ready, thumb: await thumbnail(ready.data) } });
  }
  const rooms = await prisma.room.findMany({ where: { photoCompressed: false, photoType: { not: null } }, select: { id: true } });
  for (const { id } of rooms) {
    const room = await prisma.room.findUnique({ where: { id }, select: { photo: true, photoType: true } });
    const ready = await preparePhoto({ data: Buffer.from(room.photo), type: room.photoType });
    await prisma.room.update({ where: { id }, data: { photo: ready.data, photoType: ready.type, photoCompressed: true } });
  }
}

module.exports = { preparePhoto, thumbnail, optimizeStoredPhotos };
