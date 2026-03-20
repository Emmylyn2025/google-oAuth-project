import express from "express";
import { googleRegistration, redirectHandler } from "../controllers/user";


const router = express.Router();

router.get('/auth', googleRegistration);
router.get('/auth/callback', redirectHandler);


export default router;