
import * as repo from "../repositories/transactionRepos.js";
import { AddUserTransactionsDto, GetUserTransactionsDto, UpdateUserTransactionsDto } from "@project/shared-types";

export const getUserTransactions = async (dto: GetUserTransactionsDto) => 
  repo.getUserTransactions(dto);

export const addUserTransactions = async (dto: AddUserTransactionsDto) => 
  repo.addUserTransactions(dto);

export const getUserCategories = async (user_id: string) => 
  repo.getUserCategories(user_id);

export const updateUserTransactions = async (dto: UpdateUserTransactionsDto) => 
  repo.updateUserTransactions(dto);

export const deleteUserTransactions = async (user_id: string, id: number) =>
  repo.deleteUserTransactions(user_id, id);