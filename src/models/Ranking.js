import mongoose from 'mongoose';

const RankingSchema = new mongoose.Schema({
  usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  nome: { type: String, required: true },
  pontuacao: { type: Number, required: true },
  data: { type: Date, default: Date.now }
});

export const Ranking = mongoose.models.Ranking || mongoose.model('Ranking', RankingSchema, 'ranking');
