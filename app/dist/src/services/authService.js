"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const AppError_1 = require("../errors/AppError");
const User_1 = require("../models/User");
const validation_1 = require("../utils/validation");
const SALT_ROUNDS = 10;
const TOKEN_TTL = '1h';
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
function signToken(user) {
    if (!env_1.env.jwtSecret) {
        throw new Error('JWT_SECRET is not configured');
    }
    return jsonwebtoken_1.default.sign({ sub: user.id, role: user.role }, env_1.env.jwtSecret, { expiresIn: TOKEN_TTL });
}
function toPublicUser(user) {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
}
async function register(input) {
    const name = (0, validation_1.requireText)(input.name, 'name');
    const email = (0, validation_1.requireText)(input.email, 'email').toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
        throw new AppError_1.AppError(400, 'email is invalid');
    }
    if (typeof input.password !== 'string' || input.password.length < 8) {
        throw new AppError_1.AppError(400, 'password must be at least 8 characters');
    }
    if (await User_1.UserModel.exists({ email })) {
        throw new AppError_1.AppError(409, 'email is already registered');
    }
    const passwordHash = await bcrypt_1.default.hash(input.password, SALT_ROUNDS);
    const user = await User_1.UserModel.create({ name, email, passwordHash, role: 'user' });
    return { token: signToken(user), user: toPublicUser(user) };
}
async function login(email, password) {
    const invalid = new AppError_1.AppError(401, 'invalid email or password');
    if (typeof email !== 'string' || typeof password !== 'string') {
        throw invalid;
    }
    const user = await User_1.UserModel.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt_1.default.compare(password, user.passwordHash))) {
        throw invalid;
    }
    return { token: signToken(user), user: toPublicUser(user) };
}
