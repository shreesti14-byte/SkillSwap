import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'skillswap_token';

export const signToken = (payload) => {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

export const verifyToken = (token) => {
  return jwt.verify(token, env.jwtSecret);
};

export const signPendingGoogleToken = (payload) => {
  return jwt.sign({ ...payload, purpose: 'google_onboarding' }, env.jwtSecret, {
    expiresIn: '10m',
  });
};

export const verifyPendingGoogleToken = (token) => {
  const decoded = jwt.verify(token, env.jwtSecret);
  if (decoded?.purpose !== 'google_onboarding') {
    throw new Error('Invalid pending Google token');
  }
  return decoded;
};

export const setAuthCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    path: '/',
  });
};
