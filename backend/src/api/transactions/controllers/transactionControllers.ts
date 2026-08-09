// backend\src\api\transactions\controllers\transactionControllers.ts
import { Request, Response } from "express";
import * as service from "../services/transactionServices.js";
import { AddUserTransactionsDto, GetUserTransactionsDto, UpdateUserTransactionsDto } from "@project/shared-types";

export const getUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  const limit = parseInt(req.query.limit as string) || 20;
  const last_id = req.query.last_id ? parseInt(req.query.last_id as string) : undefined;
  const last_transaction_date = (req.query.last_transaction_date as string) || undefined;

  if (!user_id) {
    return res.status(400).json({ message: "Invalid User ID" });
  }

  const dto: GetUserTransactionsDto = {
    last_id,
    last_transaction_date,
    limit
  };

  try {
    const result = await service.getUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get user transaction data" });
  }
};


export const getUserCategories = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;

  if (!user_id) {
    return res.status(400).json({ message: "Invalid User ID" });
  }
  
  try {
    const result = await service.getUserCategories(user_id);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get categories" });
  }
};


export const addUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  const category_id = req.body.category_id;
  const description = req.body.description;
  const amount = req.body.amount;
  const transaction_date = req.body.transaction_date;

  if (!user_id) {
    return res.status(400).json({ message: "Invalid User ID" });
  }
  
  const dto: AddUserTransactionsDto = {
    category_id,
    description,
    amount,
    transaction_date
  }
  try {
    const result = await service.addUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to add user transaction data" });
  }
};

export const updateUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  const id = req.params.id;
  const category_id = req.body.category_id || undefined;
  const description = req.body.description || undefined;
  const amount = req.body.amount || undefined;
  const transaction_date = req.body.transaction_date || undefined;

  const dto: UpdateUserTransactionsDto = {
    id,
    category_id,
    description,
    amount,
    transaction_date,
  }

  try {
    const result = await service.updateUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update user transaction data" });
  }
};

export const deleteUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  const id = parseInt(req.params.id as string);

  if (!user_id) {
    return res.status(400).json({ message: "User ID is missing" });
  }

  if (!id) {
    return res.status(400).json({ message: "Transaction ID is missing" });
  }
  
  try {
    const result = await service.deleteUserTransactions(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete user transaction data" });
  }
};

export const getDashboardData = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  const month = req.query.month as string | undefined;

  if (!user_id) {
    return res.status(400).json({ message: "User ID is missing" });
  }

  try {
    const result = await service.getDashboardData(user_id, month);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get dashboard data" });
  }
}

