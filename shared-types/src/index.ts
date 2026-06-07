export interface User {
  id: string;
  name: string;
  email: string;
  role: string | null;
  createdAt: Date;
}

export interface IncomeList {
  id: number;
  amount: number;
  created_at: string;
  created_by: string;
}

export interface AddMontlyIncomeDto {
  amount: number;
}

export interface AddMontlyIncomeDtoWithUser extends AddMontlyIncomeDto {
  user_id: string;
}

export interface IncomeRecord {
  id: number;
  amount: number;
  created_at: string;
  created_by: string;
}