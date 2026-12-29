import jwt from 'jsonwebtoken';


const JWT_SECRET = process.env.JWT_SECRET || 'chave_secreta_super_segura_quiz';

export function autenticarToken(req, res, next) {
  const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1]; // Formato: "Bearer TOKEN"
  
    if (!token) {
      return res
        .status(401)
        .json({ erro: "Acesso negado. Faça login primeiro." });
    }
  
    jwt.verify(token, JWT_SECRET, (erro, usuarioDecodificado) => {
      if (erro) {
        return res
          .status(403)
          .json({ erro: "Sessão expirada ou token inválido." });
      }
      req.usuario = usuarioDecodificado; // Guarda { id, nome } na requisição
      next();
    });
}
