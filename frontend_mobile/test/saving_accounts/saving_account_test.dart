import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/saving_accounts/model/saving_account.dart';
import 'package:track_wallet_mobile/features/saving_accounts/utils/account_view.dart';
import 'package:track_wallet_mobile/features/transactions/model/transaction.dart';
import 'package:track_wallet_mobile/features/transactions/utils/transaction_view.dart';

Map<String, dynamic> _accountJson({
  String name = 'Moomoo',
  bool archived = false,
  num contributed = 800,
  num currentValue = 980.4,
  num gain = 180.4,
  num? gainPct = 22.55,
  String? lastValuedAt = '2026-10-31',
}) =>
    {
      'id': '5',
      'name': name,
      'account_type': 'INVESTMENT',
      'archived': archived,
      'transaction_count': 2,
      'contributed': contributed,
      'current_value': currentValue,
      'gain': gain,
      'gain_pct': gainPct,
      'last_valued_at': lastValuedAt,
    };

Map<String, dynamic> _transactionJson({Map<String, dynamic>? saving, String type = 'SAVING'}) => {
      'transaction_id': '40',
      'category_id': '4',
      'description': 'Moomoo cash out',
      'amount': '200.00',
      'transaction_date': '2026-11-05T00:00:00.000Z',
      'category_name': 'Investment',
      'category_type': type,
      'fuel': null,
      'saving': saving,
    };

void main() {
  group('SavingAccount.fromJson', () {
    test('parses the numbers and the latest value date', () {
      final a = SavingAccount.fromJson(_accountJson());

      expect(a.id, 5);
      expect(a.contributed, 800);
      expect(a.currentValue, 980.4);
      expect(a.gainPct, 22.55);
      expect(a.lastValuedAt, '2026-10-31');
    });

    test('row shows value and gain, or "No value yet" without a value', () {
      final valued = toAccountRow(SavingAccount.fromJson(_accountJson()));
      final unvalued = toAccountRow(SavingAccount.fromJson(
        _accountJson(currentValue: 800, gain: 0, gainPct: 0, lastValuedAt: null),
      ));

      expect(valued.valueLabel, 'RM 980.40');
      expect(valued.gainLabel, '+ RM 180.40 +22.55%');
      expect(valued.trend, GainTrend.up);
      expect(unvalued.gainLabel, 'No value yet');
      expect(unvalued.trend, GainTrend.flat);
    });

    test('totals leave archived accounts out', () {
      final items = totalStatItems([
        SavingAccount.fromJson(_accountJson()),
        SavingAccount.fromJson(_accountJson(name: 'Old', archived: true, contributed: 100, currentValue: 50, gain: -50)),
      ]);

      expect(items.map((i) => i.value), ['RM 800.00', 'RM 980.40', '+ RM 180.40']);
    });

    test('sorts active accounts by name, archived last', () {
      final sorted = sortAccounts([
        SavingAccount.fromJson(_accountJson(name: 'asnb', archived: true)),
        SavingAccount.fromJson(_accountJson(name: 'Moomoo')),
        SavingAccount.fromJson(_accountJson(name: 'BSN')),
      ]);

      expect(sorted.map((a) => a.name), ['BSN', 'Moomoo', 'asnb']);
    });
  });

  group('saving on transactions', () {
    test('a withdrawal is parsed, labelled and shown as money coming back', () {
      final t = Transaction.fromJson(
        _transactionJson(saving: {'account_id': '5', 'account_name': 'Moomoo', 'is_withdrawal': true}),
      );
      final view = toTransactionView(t);

      expect(t.saving!.accountId, 5);
      expect(t.isWithdrawal, isTrue);
      expect(view.amountLabel, '+ RM 200.00');
      expect(view.subtitle, contains('Withdrawal · Moomoo'));
    });

    test('an unlinked deposit has no account line and takes from the balance', () {
      final t = Transaction.fromJson(
        _transactionJson(saving: {'account_id': null, 'account_name': null, 'is_withdrawal': false}),
      );
      final view = toTransactionView(t);

      expect(t.saving!.accountId, isNull);
      expect(view.amountLabel, '- RM 200.00');
      expect(view.subtitle, isNot(contains('Deposit')));
    });

    test('a non-saving transaction has no saving', () {
      expect(Transaction.fromJson(_transactionJson(type: 'EXPENSE')).saving, isNull);
    });

    test('payload sends saving only when set', () {
      final date = DateTime(2026, 11, 5);
      final withSaving = TransactionPayload(
        categoryId: 4,
        description: 'x',
        amount: 200,
        date: date,
        saving: const SavingPayload(accountId: 5, isWithdrawal: true),
      ).toJson();
      final without = TransactionPayload(categoryId: 4, description: 'x', amount: 200, date: date).toJson();

      expect(withSaving['saving'], {'account_id': 5, 'is_withdrawal': true});
      expect(without.containsKey('saving'), isFalse);
    });
  });

  test('ValuationChange parses an add and a delete response', () {
    final added = ValuationChange.fromJson({
      'valuation': {'id': '9', 'account_id': '5', 'valuation_date': '2026-11-01', 'value': '5320.50'},
      'account': _accountJson(),
    });
    final deleted = ValuationChange.fromJson({'valuation_id': '9', 'account': _accountJson()});

    expect(added.valuationId, 9);
    expect(added.valuation!.value, 5320.5);
    expect(deleted.valuationId, 9);
    expect(deleted.valuation, isNull);
    expect(deleted.account.name, 'Moomoo');
  });
}
