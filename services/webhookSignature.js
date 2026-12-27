const crypto = require('crypto');

function verifySignature(rawBody, header, secret, toleranceSec = 300) {
  const match = /^t=(\d+),v1=([a-f0-9]{64})$/i.exec(header || '');
  if (!match || !secret || !rawBody) return false;

  const [, t, signature] = match;
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) return false;

  const expected = crypto.createHmac('sha256', secret).update(`${t}.`).update(rawBody).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

module.exports = { verifySignature };
