import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import "dotenv/config";
import authRoutes from './routes/authRoutes.js';
import perguntaRoutes from "./routes/perguntaRoutes.js";
import rankingRoutes from './routes/rankingRoutes.js';

const app = express();
app.use(cors());
app.use(express.json());

// Middleware de conexão antes das rotas
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Erro ao conectar no MongoDB:", error);
    res.status(500).json({ erro: "Falha na conexão com o banco de dados" });
  }
});

// Rotas
app.use('/api', authRoutes);
app.use("/api/perguntas", perguntaRoutes);
app.use('/api/ranking', rankingRoutes);

export default app;
