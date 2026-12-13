"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireText = requireText;
exports.requireNumber = requireNumber;
exports.requireInteger = requireInteger;
exports.requireObjectId = requireObjectId;
const mongoose_1 = require("mongoose");
const AppError_1 = require("../errors/AppError");
function requireText(value, field) {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new AppError_1.AppError(400, `${field} is required`);
    }
    return value.trim();
}
function requireNumber(value, field, min) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min) {
        throw new AppError_1.AppError(400, `${field} must be a number of at least ${min}`);
    }
    return value;
}
function requireInteger(value, field, min) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
        throw new AppError_1.AppError(400, `${field} must be a whole number of at least ${min}`);
    }
    return value;
}
function requireObjectId(id, notFoundMessage) {
    if (!mongoose_1.Types.ObjectId.isValid(id)) {
        throw new AppError_1.AppError(404, notFoundMessage);
    }
}
