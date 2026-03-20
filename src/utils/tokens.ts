import jwt from "jsonwebtoken"
import dotenv from "dotenv";
import { Response } from "express";
dotenv.config();

export interface userPayload {
  id: string,
  username: string,
  email: string,
  role: 'USER' | 'ADMIN',
  isEmailVer: boolean
}

export const generateTokens = (user: userPayload) => {
  const refreshSecret = process.env.refresh_secret;
  const accessSecret = process.env.access_secret;

  if (!refreshSecret || !accessSecret) {
    new Error("Tokens secret are not in enviromental variables");
  }

  const accessToken = jwt.sign({
    id: user?.id,
    username: user?.username,
    email: user?.email,
    role: user?.role,
    isEmailVer: user?.isEmailVer
  }, accessSecret as string, { expiresIn: "30min" });

  const refreshToken = jwt.sign({
    id: user?.id,
    username: user?.username,
    email: user?.email,
    role: user?.role,
    isEmailVer: user?.isEmailVer
  }, refreshSecret as string, { expiresIn: "30d" });

  return { accessToken, refreshToken };
}

export const saveRefreshToken = (res: Response, token: string) => {
  res.cookie('refreshtoken', token, {
    httpOnly: true,
    secure: false,
    maxAge: 30 * 24 * 60 * 60 * 1000,
    sameSite: 'none'
  });
}