const { Queue, Worker } = require('bullmq');
const Redis = require('ioredis');
const { redis, nearestRiders } = require('./riderLocation');
const { createOffer } = require('./dispatchStore');

const connection = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', { maxRetriesPerRequest: null });
const queue = new Queue('dispatch', { connection });

const enqueue = (data, delay = 0) =>
  queue.add('offer', data, { delay, removeOnComplete: true, attempts: 3, backoff: 1000 });

async function offerNext({ orderId, lat, lng, capacity = 2, tried = [] }) {
  if (await redis.exists(`order:${orderId}:rider`)) return;   // already assigned

  for (const riderId of await nearestRiders(lat, lng)) {
    if (tried.includes(riderId)) continue;
    if (await redis.scard(`rider:${riderId}:orders`) >= capacity) continue;
    const offerId = await createOffer(orderId, riderId);
    if (!offerId) break;   // an offer is still open
    console.log('Offered', orderId, 'to', riderId);
    return enqueue({ orderId, lat, lng, capacity, tried: [...tried, riderId] }, 31000);
  }
  // nobody available now: start over shortly
  return enqueue({ orderId, lat, lng, capacity, tried: [] }, 5000);
}

const startWorker = () => new Worker('dispatch', job => offerNext(job.data), { connection, concurrency: 10 });

module.exports = { enqueue, startWorker, offerNext, queue, connection };
