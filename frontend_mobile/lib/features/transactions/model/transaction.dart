// frontend_mobile\lib\features\transactions\model\transaction.dart
import '../../../shared/utils/format.dart';
import '../../categories/model/category.dart';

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
  CategoryKind get kind => categoryKindOf(categoryType);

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

/// Body for POST /api/transactions/data and PUT /api/transactions/data/:id.
class TransactionPayload {
  const TransactionPayload({
    required this.categoryId,
    required this.description,
    required this.amount,
    required this.date,
  });

  final int categoryId;
  final String description;
  final double amount;
  final DateTime date;

  Map<String, dynamic> toJson() => {
        'category_id': categoryId,
        'description': description,
        'amount': amount,
        'transaction_date': toApiDate(date),
      };
}

class TransactionCursor {
  const TransactionCursor({required this.lastId, required this.lastTransactionDate});
  final int lastId;
  final String lastTransactionDate;

  factory TransactionCursor.fromJson(Map<String, dynamic> json) => TransactionCursor(
        lastId: int.parse(json['last_id'].toString()),
        lastTransactionDate: json['last_transaction_date'] as String,
      );

  Map<String, dynamic> toQuery() => {
        'last_id': lastId,
        'last_transaction_date': lastTransactionDate,
      };
}

class TransactionPage {
  const TransactionPage({required this.transactions, required this.nextCursor});
  final List<Transaction> transactions;
  final TransactionCursor? nextCursor;

  factory TransactionPage.fromJson(Map<String, dynamic> json) {
    final rows = json['rows'] as List<dynamic>? ?? [];
    final cursorJson = json['nextCursor'] as Map<String, dynamic>?;
    return TransactionPage(
      transactions: rows
          .map((row) => Transaction.fromJson(row as Map<String, dynamic>))
          .toList(),
      nextCursor: cursorJson == null ? null : TransactionCursor.fromJson(cursorJson),
    );
  }
}
