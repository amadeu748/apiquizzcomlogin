import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { connectDB } from "./config/db.js";
import "dotenv/config";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";


// Importação dos Models separados
import { Usuario } from "./models/Usuario.js";
import { Pergunta } from "./models/Pergunta.js";
import { Ranking } from "./models/Ranking.js";

// Importação das Rotas
// import authRoutes from './routes/authRoutes.js';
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

// app.use('/api/login', authRoutes);
app.use("/api/perguntas", perguntaRoutes);
app.use('/api/ranking', rankingRoutes);

// Em produção (ex: Vercel), coloque essa chave em uma variável de ambiente (.env)
const JWT_SECRET = process.env.JWT_SECRET || "chave_secreta_super_segura_quiz";



// --- ROTAS DE AUTENTICAÇÃO ---

app.post("/api/register", async (req, res) => {
  try {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha || senha.length < 6) {
      return res
        .status(400)
        .json({
          erro: "Preencha todos os campos (senha mínimo 6 caracteres).",
        });
    }

    const usuarioExistente = await Usuario.findOne({ email });
    if (usuarioExistente) {
      return res.status(400).json({ erro: "Este e-mail já está cadastrado." });
    }

    const salt = await bcrypt.genSalt(10);
    const senhaHash = await bcrypt.hash(senha, salt);

    const novoUsuario = new Usuario({ nome, email, senha: senhaHash });
    await novoUsuario.save();

    res.status(201).json({ mensagem: "Usuário cadastrado com sucesso!" });
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao cadastrar usuário." });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, senha } = req.body;
    const usuario = await Usuario.findOne({ email });

    if (!usuario) {
      return res.status(400).json({ erro: "E-mail ou senha inválidos." });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      return res.status(400).json({ erro: "E-mail ou senha inválidos." });
    }

    // Gera token válido por 7 dias
    const token = jwt.sign(
      { id: usuario._id, nome: usuario.nome },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({ token, nome: usuario.nome });
  } catch (erro) {
    res.status(500).json({ erro: "Erro ao realizar login." });
  }
});


export default app;
