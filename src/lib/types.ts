export type Produto = {
  id: number;
  produto: string;
  quantidade: number;
  estado: string;
  setor: string | null;
  responsavel: string | null;
  observacao: string | null;
  categoria: string | null;
  estoque_minimo: number;
  created_at: string;
  updated_at: string;
};

export const ESTADOS = ["Novo", "Bom", "Regular", "Danificado", "Em manutenção"] as const;

export type TipoMovimentacao =
  | "criacao"
  | "atualizacao"
  | "ajuste_quantidade"
  | "exclusao";

export type Movimentacao = {
  id: number;
  produto_id: number | null;
  produto_nome: string;
  tipo: TipoMovimentacao;
  descricao: string;
  usuario_email: string | null;
  created_at: string;
};
