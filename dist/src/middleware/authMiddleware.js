"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireAdmin = requireAdmin;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const AppError_1 = require("../errors/AppError");
function requireAuth(req, _res, next) {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
        next(new AppError_1.AppError(401, 'authentication required'));
        return;
    }
    try {
        const payload = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
        req.auth = { userId: payload.sub, role: payload.role };
        next();
    }
    catch {
        next(new AppError_1.AppError(401, 'invalid or expired token'));
    }
}
function requireAdmin(req, _res, next) {
    if (req.auth?.role !== 'admin') {
        next(new AppError_1.AppError(403, 'admin access required'));
        return;
    }
    next();
}
