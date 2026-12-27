const { randomUUID } = require('crypto');
const { redis } = require('./riderLocation');

const OFFER = `
if redis.call('EXISTS', 'order:'..ARGV[1]..':rider') == 1 then return 0 end
if not redis.call('SET', 'order:'..ARGV[1]..':offer', ARGV[3], 'NX', 'EX', 30) then return 0 end
redis.call('HSET', 'offer:'..ARGV[3], 'order', ARGV[1], 'rider', ARGV[2])
redis.call('EXPIRE', 'offer:'..ARGV[3], 30)
return 1`;

const ACCEPT = `
local key = 'offer:'..ARGV[1]
local order = redis.call('HGET', key, 'order')
if not order then return 'EXPIRED' end
if redis.call('HGET', key, 'rider') ~= ARGV[2] then return 'FORBIDDEN' end
if redis.call('EXISTS', 'order:'..order..':rider') == 1 then return 'TAKEN' end
local load = 'rider:'..ARGV[2]..':orders'
if redis.call('SCARD', load) >= tonumber(ARGV[3]) then return 'FULL' end
redis.call('SET', 'order:'..order..':rider', ARGV[2])
redis.call('SADD', load, order)
redis.call('DEL', key, 'order:'..order..':offer')
return 'OK'`;

async function createOffer(orderId, riderId) {
  const offerId = randomUUID();
  const made = await redis.eval(OFFER, 0, orderId, riderId, offerId);
  return made ? offerId : null;
}

const acceptOffer = (offerId, riderId, capacity) =>
  redis.eval(ACCEPT, 0, offerId, riderId, capacity);

module.exports = { createOffer, acceptOffer };
