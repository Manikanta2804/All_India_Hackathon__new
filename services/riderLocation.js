const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');

async function saveLocation(riderId, lat, lng) {
  await redis.multi()
    .geoadd('riders:geo', lng, lat, riderId)
    .zadd('riders:seen', Date.now(), riderId)
    .exec();
}

async function nearestRiders(lat, lng, radiusKm = 5) {
  const ids = await redis.geosearch('riders:geo', 'FROMLONLAT', lng, lat, 'BYRADIUS', radiusKm, 'km', 'ASC');
  if (!ids.length) return [];
  const seen = await redis.zmscore('riders:seen', ...ids);
  const cutoff = Date.now() - 60000;
  return ids.filter((id, i) => Number(seen[i]) >= cutoff);
}

module.exports = { redis, saveLocation, nearestRiders };
