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
    user_id,    
    last_id,
    last_transaction_date,
    limit
  };

  try {
    const result = await service.getUserTransactions(dto);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get user transaction data" });
  }
};


export const getUserCategories = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  
  try {
    const result = await service.getUserCategories(user_id);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get categories" });
  }
}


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
    user_id,
    category_id,
    description,
    amount,
    transaction_date
  }
  try {
    const result = await service.addUserTransactions(dto);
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
    user_id,
    id,
    category_id,
    description,
    amount,
    transaction_date,
  }

  try {
    const result = await service.updateUserTransactions(dto);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update user transaction data" });
  }
};

export const deleteUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user.id;
  const id = parseInt(req.params.id as string);
  
  try {
    const result = await service.deleteUserTransactions(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete user transaction data" });
  }
};

