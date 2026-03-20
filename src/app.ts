import express from "express";
import cookieParser from "cookie-parser"
import router from "./routes/router";

const app = express();
app.use('/second', router);
app.use(cookieParser());

export default app;