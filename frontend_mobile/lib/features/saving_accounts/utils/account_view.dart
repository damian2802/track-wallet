import '../../../shared/utils/format.dart';
import '../../../shared/widget/stat_grid.dart';
import '../../transactions/model/transaction.dart';
import '../model/saving_account.dart';

String accountTypeLabel(String type) => switch (type) {
      'SAVINGS' => 'Savings',
      _ => 'Investment',
    };

/// Same order as the backend: active accounts first, then by name.
List<SavingAccount> sortAccounts(List<SavingAccount> accounts) => [...accounts]..sort((a, b) {
    if (a.archived != b.archived) return a.archived ? 1 : -1;
    final byName = a.name.toLowerCase().compareTo(b.name.toLowerCase());
    return byName != 0 ? byName : a.id.compareTo(b.id);
  });

/// `+ RM 24.50`, `- RM 3.00`, `RM 0.00`
String _signed(double n) => n > 0
    ? '+ ${formatCurrency(n)}'
    : n < 0
        ? '- ${formatCurrency(-n)}'
        : formatCurrency(0);

String _pct(double? n) => n == null ? '' : '${n > 0 ? '+' : ''}${n.toStringAsFixed(2)}%';

/// Up / down / no change, for the gain colour.
enum GainTrend { up, down, flat }

GainTrend _trend(double gain) => gain > 0 ? GainTrend.up : (gain < 0 ? GainTrend.down : GainTrend.flat);

/// An account in the list, ready to render.
typedef AccountRow = ({
  SavingAccount account,
  String summary,
  String valueLabel,
  String gainLabel,
  GainTrend trend,
});

AccountRow toAccountRow(SavingAccount a) => (
      account: a,
      summary: '${accountTypeLabel(a.accountType)} · put in ${formatCurrency(a.contributed)}',
      valueLabel: formatCurrency(a.currentValue),
      // Without a value typed in the gain is always 0: say so instead.
      gainLabel: a.lastValuedAt == null ? 'No value yet' : [_signed(a.gain), _pct(a.gainPct)].join(' ').trim(),
      trend: a.lastValuedAt == null ? GainTrend.flat : _trend(a.gain),
    );

/// The cards for one account.
List<StatItem> accountStatItems(SavingAccount a) => [
      (title: 'Put in', value: formatCurrency(a.contributed), hint: 'Deposits minus withdrawals'),
      (
        title: 'Worth now',
        value: formatCurrency(a.currentValue),
        hint: a.lastValuedAt == null ? 'No value entered yet' : 'Value of ${a.lastValuedAt}, plus what moved since',
      ),
      (title: 'Gain / loss', value: _signed(a.gain), hint: _pct(a.gainPct)),
    ];

/// Totals over the active accounts, shown above the list.
List<StatItem> totalStatItems(List<SavingAccount> accounts) {
  final active = accounts.where((a) => !a.archived);
  final contributed = active.fold(0.0, (t, a) => t + a.contributed);
  final value = active.fold(0.0, (t, a) => t + a.currentValue);
  final gain = value - contributed;

  return [
    (title: 'Total put in', value: formatCurrency(contributed), hint: 'Active accounts'),
    (title: 'Total worth', value: formatCurrency(value), hint: 'Active accounts'),
    (title: 'Total gain / loss', value: _signed(gain), hint: contributed > 0 ? _pct(gain / contributed * 100) : ''),
  ];
}

/// A value in the list, ready to render.
typedef ValuationRow = ({int id, String dateLabel, String valueLabel});

ValuationRow toValuationRow(AccountValuation v) =>
    (id: v.id, dateLabel: formatDate(v.date), valueLabel: formatCurrency(v.value));

/// A deposit or withdrawal of the account, ready to render.
typedef AccountTransactionRow = ({int id, String title, String subtitle, String amountLabel, bool isWithdrawal});

AccountTransactionRow toAccountTransactionRow(Transaction t) => (
      id: t.id,
      title: t.description.isEmpty ? '—' : t.description,
      subtitle: '${t.isWithdrawal ? 'Withdrawal' : 'Deposit'} · ${formatDate(t.date)}',
      amountLabel: '${t.isWithdrawal ? '-' : '+'} ${formatCurrency(t.amount)}',
      isWithdrawal: t.isWithdrawal,
    );
