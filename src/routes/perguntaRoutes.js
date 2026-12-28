import express from "express";
import { Pergunta } from "../models/Pergunta.js";

const router = express.Router();

// Rota: GET /api/perguntas
router.get("/", async (req, res) => {
  try {
    const perguntas = await Pergunta.find().select("-correta");

    function embaralhar(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    const itensAleatorios = embaralhar(perguntas);

    res.json(itensAleatorios.slice(0, 10)); // Retorna apenas as 10 primeiras perguntas
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar perguntas" });
  }
});

export default router;
