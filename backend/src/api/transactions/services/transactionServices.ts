
import * as repo from "../repositories/transactionRepos.js";
import { AddUserTransactionsDto, GetUserTransactionsDto, UpdateUserTransactionsDto } from "@project/shared-types";

export const getUserTransactions = async (user_id: string, dto: GetUserTransactionsDto) => 
  repo.getUserTransactions(user_id, dto);

export const addUserTransactions = async (user_id: string, dto: AddUserTransactionsDto) => 
  repo.addUserTransactions(user_id, dto);

export const getUserCategories = async (user_id: string) => 
  repo.getUserCategories(user_id);

export const updateUserTransactions = async (user_id: string, dto: UpdateUserTransactionsDto) => 
  repo.updateUserTransactions(user_id, dto);

export const deleteUserTransactions = async (user_id: string, id: number) =>
  repo.deleteUserTransactions(user_id, id);