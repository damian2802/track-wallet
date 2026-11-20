// frontend_mobile\lib\features\saving_accounts\model\saving_account.dart

/// Allowed `account_type` values, mirroring SAVING_ACCOUNT_TYPES in shared-types.
const savingAccountTypes = ['SAVINGS', 'INVESTMENT'];

/// Limit mirroring shared-types.
const savingAccountNameMaxLength = 50;

double _num(Object? value) => double.parse((value ?? 0).toString());

/// Row of GET /api/saving-accounts (SavingAccount in shared-types).
class SavingAccount {
  const SavingAccount({
    required this.id,
    required this.name,
    required this.accountType,
    required this.archived,
    required this.transactionCount,
    required this.contributed,
    required this.currentValue,
    required this.gain,
    required this.gainPct,
    required this.lastValuedAt,
  });

  final int id;
  final String name;
  final String accountType;
  final bool archived;
  final int transactionCount;

  /// Deposits minus withdrawals.
  final double contributed;

  /// Latest value plus what moved after it, or [contributed] without a value.
  final double currentValue;
  final double gain;

  /// Null when nothing is contributed.
  final double? gainPct;

  /// Day of the latest value (YYYY-MM-DD), null without one.
  final String? lastValuedAt;

  factory SavingAccount.fromJson(Map<String, dynamic> json) => SavingAccount(
        id: int.parse(json['id'].toString()),
        name: json['name'] as String,
        accountType: json['account_type'] as String,
        archived: json['archived'] as bool? ?? false,
        transactionCount: (json['transaction_count'] as num? ?? 0).toInt(),
        contributed: _num(json['contributed']),
        currentValue: _num(json['current_value']),
        gain: _num(json['gain']),
        gainPct: json['gain_pct'] == null ? null : _num(json['gain_pct']),
        lastValuedAt: json['last_valued_at'] as String?,
      );
}

/// Body for POST /api/saving-accounts (AddSavingAccountDto in shared-types).
class SavingAccountPayload {
  const SavingAccountPayload({required this.name, required this.accountType});

  final String name;
  final String accountType;

  Map<String, dynamic> toJson() => {'name': name, 'account_type': accountType};
}

/// A value typed in for an account (AccountValuation in shared-types).
class AccountValuation {
  const AccountValuation({required this.id, required this.accountId, required this.date, required this.value});

  final int id;
  final int accountId;
  final DateTime date;
  final double value;

  factory AccountValuation.fromJson(Map<String, dynamic> json) => AccountValuation(
        id: int.parse(json['id'].toString()),
        accountId: int.parse(json['account_id'].toString()),
        date: DateTime.parse(json['valuation_date'] as String),
        value: _num(json['value']),
      );
}

class ValuationCursor {
  const ValuationCursor({required this.lastId, required this.lastValuationDate});

  final int lastId;
  final String lastValuationDate;

  factory ValuationCursor.fromJson(Map<String, dynamic> json) => ValuationCursor(
        lastId: int.parse(json['last_id'].toString()),
        lastValuationDate: json['last_valuation_date'] as String,
      );

  Map<String, dynamic> toQuery() => {'last_id': lastId, 'last_valuation_date': lastValuationDate};
}

/// Page of GET /api/saving-accounts/:id/valuations.
class ValuationPage {
  const ValuationPage({required this.valuations, required this.nextCursor});

  final List<AccountValuation> valuations;
  final ValuationCursor? nextCursor;

  factory ValuationPage.fromJson(Map<String, dynamic> json) {
    final rows = json['rows'] as List<dynamic>? ?? [];
    final cursorJson = json['nextCursor'] as Map<String, dynamic>?;
    return ValuationPage(
      valuations: rows.map((row) => AccountValuation.fromJson(row as Map<String, dynamic>)).toList(),
      nextCursor: cursorJson == null ? null : ValuationCursor.fromJson(cursorJson),
    );
  }
}

/// Response of adding or deleting a value: the value and the account's new numbers.
class ValuationChange {
  const ValuationChange({required this.valuationId, required this.valuation, required this.account});

  final int valuationId;

  /// Null after a delete.
  final AccountValuation? valuation;
  final SavingAccount account;

  factory ValuationChange.fromJson(Map<String, dynamic> json) {
    final valuation = json['valuation'] as Map<String, dynamic>?;
    return ValuationChange(
      valuationId: int.parse((valuation?['id'] ?? json['valuation_id']).toString()),
      valuation: valuation == null ? null : AccountValuation.fromJson(valuation),
      account: SavingAccount.fromJson(json['account'] as Map<String, dynamic>),
    );
  }
}
