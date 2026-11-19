import '../../../shared/utils/format.dart';
import '../../categories/model/category.dart';
import '../model/transaction.dart';

/// A transaction with its display values ready to render.
class TransactionView {
  const TransactionView({
    required this.transaction,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.kind,
  });

  final Transaction transaction;
  final String title;
  final String subtitle;
  final String amountLabel;
  final CategoryKind kind;
}

/// "Axia · 25.501 L · full · 330 km" for a fuel transaction.
String fuelLabel(FuelInfo fuel) => [
      fuel.vehicleName,
      '${formatNumber(fuel.liters)} L',
      if (fuel.isFull) 'full',
      if (fuel.tripKm != null) '${formatNumber(fuel.tripKm!)} km',
    ].join(' · ');

TransactionView toTransactionView(Transaction t) => TransactionView(
      transaction: t,
      title: t.description,
      subtitle: [
        '${t.categoryName ?? 'Uncategorised'} • ${formatDate(t.date)}',
        if (t.fuel != null) fuelLabel(t.fuel!),
      ].join('\n'),
      // Income adds to the balance; expenses and savings take from it.
      amountLabel: '${t.isIncome ? '+' : '-'} ${formatCurrency(t.amount)}',
      kind: t.kind,
    );
