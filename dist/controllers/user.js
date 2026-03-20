"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redirectHandler = exports.googleRegistration = void 0;
const google_1 = __importDefault(require("../utils/google"));
const prismaClient_1 = __importDefault(require("../prisma/prismaClient"));
const crypto_1 = __importDefault(require("crypto"));
const hashpassword_1 = require("../utils/hashpassword");
const tokens_1 = require("../utils/tokens");
const tokens_2 = require("../utils/tokens");
const redis_1 = __importDefault(require("../redis/redis"));
const googleRegistration = async (req, res) => {
    try {
        const client = (0, google_1.default)();
        const url = client.generateAuthUrl({
            access_type: "offline",
            prompt: "consent",
            scope: ["openid", "email", "profile"]
        });
        //console.log(url);
        return res.redirect(url);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};
exports.googleRegistration = googleRegistration;
const redirectHandler = async (req, res) => {
    const code = req.query.code;
    if (!code) {
        return res.status(400).json({
            message: "Code is not present in th url"
        });
    }
    const client = (0, google_1.default)();
    const { tokens } = await client.getToken(code);
    if (!tokens?.id_token) {
        return res.status(400).json({
            message: "Google id token is not present"
        });
    }
    //const {id_token, access_token, refresh_token} = tokens
    const ticket = await client.verifyIdToken({
        idToken: tokens?.id_token,
        audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const email = payload?.email;
    const emailVerified = payload?.email_verified;
    //const username = payload?.given_name;
    if (!email || !emailVerified) {
        return res.status(401).json({
            message: "Email not verified by google"
        });
    }
    const normalizedEmail = email.toLowerCase().trim();
    let user = await prismaClient_1.default.user.findUnique({
        where: {
            email: normalizedEmail
        }
    });
    if (!user) {
        const randomPassword = await crypto_1.default.randomBytes(16).toString('hex');
        const hashed = await (0, hashpassword_1.hashPassword)(randomPassword);
        await prismaClient_1.default.user.create({
            data: {
                username: payload?.given_name,
                email: normalizedEmail,
                password: hashed,
                isEmailVer: true,
            }
        });
    }
    if (user?.isEmailVer === false) {
        await prismaClient_1.default.user.update({
            where: {
                id: user?.id
            },
            data: {
                isEmailVer: true
            }
        });
    }
    const { accessToken, refreshToken } = (0, tokens_1.generateTokens)(user);
    //Save refresh token in cookie
    (0, tokens_2.saveRefreshToken)(res, refreshToken);
    //Save refresh token in redis
    await redis_1.default.set(`user:${user?.id}`, refreshToken, { EX: 2592000 });
    res.json({
        message: "Google login successful",
        token: accessToken
    });
};
exports.redirectHandler = redirectHandler;
