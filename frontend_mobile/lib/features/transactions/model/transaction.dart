// frontend_mobile\lib\features\transactions\model\transaction.dart
class Transaction {
  const Transaction({
    required this.id,
    required this.categoryId,
    required this.description,
    required this.amount,
    required this.date,
    required this.categoryName,
    required this.categoryType,
  });

  final int id;
  final int categoryId;
  final String description;
  final double amount;
  final DateTime date;
  final String? categoryName;
  final String? categoryType;

  bool get isIncome => categoryType == 'INCOME';

  factory Transaction.fromJson(Map<String, dynamic> json) {
    return Transaction(
      id: int.parse((json['transaction_id'] ?? json['id']).toString()),
      categoryId: int.parse(json['category_id'].toString()),
      description: json['description'] as String? ?? '',
      amount: double.parse(json['amount'].toString()),
      date: DateTime.parse(json['transaction_date'] as String),
      categoryName: json['category_name'] as String?,
      categoryType: json['category_type'] as String?,
    );
  }
}

class TransactionCursor {
  const TransactionCursor({required this.lastId, required this.lastTransactionDate});
  final int lastId;
  final String lastTransactionDate;

  factory TransactionCursor.fromJson(Map<String, dynamic> json) => TransactionCursor(
        lastId: int.parse(json['last_id']),
        lastTransactionDate: json['last_transaction_date'] as String,
      );
}

class TransactionPage {
  const TransactionPage({required this.transactions, required this.nextCursor});
  final List<Transaction> transactions;
  final TransactionCursor? nextCursor;
}