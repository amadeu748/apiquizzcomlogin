import mongoose from 'mongoose';

const PerguntaSchema = new mongoose.Schema({
  pergunta: String,
  opcoes: [String],
  correta: Number
});

export const Pergunta = mongoose.models.Pergunta || mongoose.model('Pergunta', PerguntaSchema, 'perguntas');
