import { Request, Response } from "express";
import googleClient from "../utils/google";
import prisma from "../prisma/prismaClient";
import crypto from "crypto";
import { hashPassword } from "../utils/hashpassword";
import { generateTokens, userPayload } from "../utils/tokens";
import { saveRefreshToken } from "../utils/tokens";
import redisClient from "../redis/redis";

export const googleRegistration = async (req: Request, res: Response) => {

  try {

    const client = googleClient();
    const url = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: ["openid", "email", "profile"]
    });

    //console.log(url);

    return res.redirect(url);

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: 'Internal server error'
    });
  }
}

export const redirectHandler = async (req: Request, res: Response) => {
  const code = req.query.code as string | undefined;

  if (!code) {
    return res.status(400).json({
      message: "Code is not present in th url"
    })
  }

  const client = googleClient();
  const { tokens } = await client.getToken(code);

  if (!tokens?.id_token) {
    return res.status(400).json({
      message: "Google id token is not present"
    })
  }

  //const {id_token, access_token, refresh_token} = tokens
  const ticket = await client.verifyIdToken({
    idToken: tokens?.id_token as string,
    audience: process.env.GOOGLE_CLIENT_ID as string
  });

  const payload = ticket.getPayload();

  const email = payload?.email;
  const emailVerified = payload?.email_verified
  //const username = payload?.given_name;

  if (!email || !emailVerified) {
    return res.status(401).json({
      message: "Email not verified by google"
    });
  }

  const normalizedEmail = email.toLowerCase().trim();


  let user = await prisma.user.findUnique({
    where: {
      email: normalizedEmail
    }
  });

  if (!user) {
    const randomPassword = await crypto.randomBytes(16).toString('hex');
    const hashed = await hashPassword(randomPassword);

    await prisma.user.create({
      data: {
        username: payload?.given_name as string,
        email: normalizedEmail,
        password: hashed,
        isEmailVer: true,
      }
    });
  }

  if (user?.isEmailVer === false) {
    await prisma.user.update({
      where: {
        id: user?.id
      },
      data: {
        isEmailVer: true
      }
    })
  }

  const { accessToken, refreshToken } = generateTokens(user as userPayload);

  //Save refresh token in cookie
  saveRefreshToken(res, refreshToken);

  //Save refresh token in redis
  await redisClient.set(`user:${user?.id}`, refreshToken, { EX: 2592000 })

  res.json({
    message: "Google login successful",
    token: accessToken
  });

}