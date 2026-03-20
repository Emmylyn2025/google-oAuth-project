"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveRefreshToken = exports.generateTokens = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const generateTokens = (user) => {
    const refreshSecret = process.env.refresh_secret;
    const accessSecret = process.env.access_secret;
    if (!refreshSecret || !accessSecret) {
        new Error("Tokens secret are not in enviromental variables");
    }
    const accessToken = jsonwebtoken_1.default.sign({
        id: user?.id,
        username: user?.username,
        email: user?.email,
        role: user?.role,
        isEmailVer: user?.isEmailVer
    }, accessSecret, { expiresIn: "30min" });
    const refreshToken = jsonwebtoken_1.default.sign({
        id: user?.id,
        username: user?.username,
        email: user?.email,
        role: user?.role,
        isEmailVer: user?.isEmailVer
    }, refreshSecret, { expiresIn: "30d" });
    return { accessToken, refreshToken };
};
exports.generateTokens = generateTokens;
const saveRefreshToken = (res, token) => {
    res.cookie('refreshtoken', token, {
        httpOnly: true,
        secure: false,
        maxAge: 30 * 24 * 60 * 60 * 1000,
        sameSite: 'none'
    });
};
exports.saveRefreshToken = saveRefreshToken;
