import { getPool } from "../../../db/connection.js";
import { AddMontlyIncomeDtoWithUser, IncomeRecord } from "@project/shared-types";

export const findIncomeByUser = async (userId: string): Promise<IncomeRecord[]> => {
  const result = await getPool().query(`
    SELECT * FROM incomes
     WHERE created_by = $1
     ORDER BY created_at DESC`,
    [userId]
  );
  return result.rows;
}

export const addMontlyIncome = async (dto: AddMontlyIncomeDtoWithUser): Promise<IncomeRecord> => {
  const result = await getPool().query(`
    INSERT INTO incomes (amount, created_by) 
    VALUES ($1, $2)
    RETURNING *
  `, [dto.amount, dto.user_id]);

  return result.rows[0];
}

export const deleteMontlyIncome = async (id: number): Promise<IncomeRecord> => {
  const result = await getPool().query(`
    DELETE FROM incomes 
    WHERE id = $1
    RETURNING *
  `, [id]);

  return result.rows[0];
}