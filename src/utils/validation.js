const HttpError = require('./httpError');

function positiveId(value, name = 'ID') {
  if (!['string', 'number'].includes(typeof value) ||
      !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) ||
      Number(value) < 1 || Number(value) > 2147483647) {
    throw new HttpError(400, `${name} must be a positive integer`);
  }
  return Number(value);
}

function text(value, name, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new HttpError(400, `${name} must be a non-empty string of at most ${maxLength} characters`);
  }
  return value.trim();
}

module.exports = { positiveId, text };
