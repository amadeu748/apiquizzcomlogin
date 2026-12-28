import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { connectDB } from './config/db.js';
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
app.use(cors());
app.use(express.json());

// Em produção (ex: Vercel), coloque essa chave em uma variável de ambiente (.env)
const JWT_SECRET = process.env.JWT_SECRET || 'chave_secreta_super_segura_quiz';

// Middleware de conexão antes das rotas
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('Erro ao conectar no MongoDB:', error);
    res.status(500).json({ erro: 'Falha na conexão com o banco de dados' });
  }
});

// --- MODELS ---
const UsuarioSchema = new mongoose.Schema({
  nome: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  senha: { type: String, required: true }
});
const Usuario = mongoose.model('Usuario', UsuarioSchema, 'usuarios');

const PerguntaSchema = new mongoose.Schema({
  pergunta: String,
  opcoes: [String],
  correta: Number
});
const Pergunta = mongoose.model('Pergunta', PerguntaSchema, 'perguntas');

const RankingSchema = new mongoose.Schema({
  usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  nome: { type: String, required: true },
  pontuacao: { type: Number, required: true },
  data: { type: Date, default: Date.now }
});
const Ranking = mongoose.model('Ranking', RankingSchema, 'ranking');

// --- MIDDLEWARE DE AUTENTICAÇÃO ---

function autenticarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Formato: "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ erro: 'Acesso negado. Faça login primeiro.' });
  }

  jwt.verify(token, JWT_SECRET, (erro, usuarioDecodificado) => {
    if (erro) {
      return res.status(403).json({ erro: 'Sessão expirada ou token inválido.' });
    }
    req.usuario = usuarioDecodificado; // Guarda { id, nome } na requisição
    next();
  });
}

// --- ROTAS DE AUTENTICAÇÃO ---

app.post('/api/register', async (req, res) => {
  try {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha || senha.length < 6) {
      return res.status(400).json({ erro: 'Preencha todos os campos (senha mínimo 6 caracteres).' });
    }

    const usuarioExistente = await Usuario.findOne({ email });
    if (usuarioExistente) {
      return res.status(400).json({ erro: 'Este e-mail já está cadastrado.' });
    }

    const salt = await bcrypt.genSalt(10);
    const senhaHash = await bcrypt.hash(senha, salt);

    const novoUsuario = new Usuario({ nome, email, senha: senhaHash });
    await novoUsuario.save();

    res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso!' });
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao cadastrar usuário.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    const usuario = await Usuario.findOne({ email });

    if (!usuario) {
      return res.status(400).json({ erro: 'E-mail ou senha inválidos.' });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      return res.status(400).json({ erro: 'E-mail ou senha inválidos.' });
    }

    // Gera token válido por 7 dias
    const token = jwt.sign(
      { id: usuario._id, nome: usuario.nome },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, nome: usuario.nome });
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao realizar login.' });
  }
});

// --- ROTAS DO QUIZ E RANKING ---

app.get('/api/perguntas', async (req, res) => {
  try {
    const perguntas = await Pergunta.find().select('-correta');

    function embaralhar(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    const itensAleatorios = embaralhar(perguntas);


    res.json(itensAleatorios.slice(0, 10)); // Retorna apenas as 10 primeiras perguntas
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar perguntas' });
  }
});

// Agora protegida pelo middleware 'autenticarToken'
app.post('/api/ranking', autenticarToken, async (req, res) => {
  try {
    const { respostas } = req.body;

    if (!Array.isArray(respostas)) {
      return res.status(400).json({ erro: 'Respostas inválidas.' });
    }

    const perguntasBanco = await Pergunta.find();
    const gabarito = {};
    perguntasBanco.forEach(p => {
      gabarito[p._id.toString()] = p.correta;
    });

    const idsRespondidos = new Set();
    let pontuacaoCalculada = 0;

    respostas.forEach(item => {
      if (!idsRespondidos.has(item.perguntaId) && gabarito[item.perguntaId] !== undefined) {
        idsRespondidos.add(item.perguntaId);
        if (gabarito[item.perguntaId] === item.respostaEscolhida) {
          pontuacaoCalculada++;
        }
      }
    });

    // O nome e o ID vêm diretamente do token validado pelo servidor
    const novoRegistro = new Ranking({
      usuarioId: req.usuario.id,
      nome: req.usuario.nome,
      pontuacao: pontuacaoCalculada
    });

    await novoRegistro.save();
    res.status(201).json(novoRegistro); 
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao validar e salvar pontuação' });
  }
});

app.get('/api/ranking', async (req, res) => {
  try {
    const top10 = await Ranking.find().sort({ pontuacao: -1, data: 1 }).limit(10);
    res.json(top10);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar ranking' });
  }
});

export default app;


