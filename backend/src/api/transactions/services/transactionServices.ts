
import * as repo from "../repositories/transactionRepos.js";
import { AddMontlyIncomeDtoWithUser, IncomeRecord } from "@project/shared-types";


export const getIncomeByUser = async (userId: string): Promise<IncomeRecord[]> => 
  repo.findIncomeByUser(userId);

export const addMontlyIncome = (dto: AddMontlyIncomeDtoWithUser): Promise<IncomeRecord> =>
  repo.addMontlyIncome(dto);

export const deleteMontlyIncome = (id: number) => 
  repo.deleteMontlyIncome(id);