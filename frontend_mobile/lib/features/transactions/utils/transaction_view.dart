import '../../../shared/utils/format.dart';
import '../model/transaction.dart';

/// A transaction with its display values ready to render.
class TransactionView {
  const TransactionView({
    required this.transaction,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.isIncome,
  });

  final Transaction transaction;
  final String title;
  final String subtitle;
  final String amountLabel;
  final bool isIncome;
}

TransactionView toTransactionView(Transaction t) => TransactionView(
      transaction: t,
      title: t.description,
      subtitle: '${t.categoryName ?? 'Uncategorised'} • ${formatDate(t.date)}',
      amountLabel: '${t.isIncome ? '+' : '-'} ${formatCurrency(t.amount)}',
      isIncome: t.isIncome,
    );
