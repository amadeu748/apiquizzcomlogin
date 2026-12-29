import express from "express";
import { Ranking } from "../models/Ranking.js";
import { Pergunta } from "../models/Pergunta.js"; // Caso valide respostas aqui
import { autenticarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Rota: GET /api/ranking
router.get("/",  async (req, res) => {
  try {
    const top10 = await Ranking.find()
      .sort({ pontuacao: -1, data: 1 })
      .limit(10);
    res.json(top10);
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar ranking" });
  }
});

// Rota: POST /api/ranking
router.post("/", autenticarToken, async (req, res) => {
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
  } catch (error) {
    res.status(500).json({ erro: "Erro ao salvar pontuação" });
  }
});

export default router;
