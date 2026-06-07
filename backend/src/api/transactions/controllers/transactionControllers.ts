import { Request, Response } from "express";
import * as service from "../services/transactionServices.js";
import { AddMontlyIncomeDtoWithUser } from "@project/shared-types";

export const getIncomeByUser = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  try {
    
    const income = await service.getIncomeByUser(user_id);
    res.json(income);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch income transactions" });
  }
};

export const addMontlyIncome = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  const amount = req.body.amount;

  const dto : AddMontlyIncomeDtoWithUser = {
    amount,
    user_id
  }

  try {
    const result = await service.addMontlyIncome(dto);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to add monthly income" });
  }
}

export const deleteMontlyIncomeById = async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string);

  try {
    const result = await service.deleteMontlyIncome(id);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete monthly income" });
  }
}