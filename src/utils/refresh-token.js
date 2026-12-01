import crypto from 'node:crypto';

export const generateRefreshToken = () => crypto.randomBytes(48).toString('hex');

export const hashRefreshToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};
