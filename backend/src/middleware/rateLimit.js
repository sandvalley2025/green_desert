import rateLimit from "express-rate-limit";

const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { message } });

export const apiLimiter = make(60 * 1000, 300, "Too many requests, slow down.");
export const loginLimiter = make(15 * 60 * 1000, 20, "Too many login attempts. Try again later.");
export const forgotLimiter = make(60 * 60 * 1000, 5, "Too many requests. Try again later.");
export const contactLimiter = make(10 * 60 * 1000, 5, "Too many messages. Please try again later.");
