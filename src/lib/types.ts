export type Produto = {
  id: number;
  produto: string;
  quantidade: number;
  estado: string;
  setor: string | null;
  responsavel: string | null;
  observacao: string | null;
  created_at: string;
  updated_at: string;
};

export const ESTADOS = ["Novo", "Bom", "Regular", "Danificado", "Em manutenção"] as const;
