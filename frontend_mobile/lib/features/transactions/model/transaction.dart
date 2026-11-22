// frontend_mobile\lib\features\transactions\model\transaction.dart
import '../../../shared/utils/format.dart';
import '../../categories/model/category.dart';
import 'transaction_filters.dart';

/// `fuel` on a transaction (FuelInfo in shared-types).
class FuelInfo {
  const FuelInfo({
    required this.vehicleId,
    required this.vehicleName,
    required this.liters,
    required this.isFull,
    required this.tripKm,
  });

  final int vehicleId;
  final String vehicleName;
  final double liters;
  final bool isFull;
  final double? tripKm;

  FuelInfo copyWithTripKm(double? tripKm) => FuelInfo(
        vehicleId: vehicleId,
        vehicleName: vehicleName,
        liters: liters,
        isFull: isFull,
        tripKm: tripKm,
      );

  factory FuelInfo.fromJson(Map<String, dynamic> json) => FuelInfo(
        vehicleId: int.parse(json['vehicle_id'].toString()),
        vehicleName: json['vehicle_name'] as String,
        liters: double.parse(json['liters'].toString()),
        isFull: json['is_full'] as bool? ?? false,
        tripKm: json['trip_km'] == null ? null : double.parse(json['trip_km'].toString()),
      );
}

/// `saving` on a transaction (SavingInfo in shared-types). Set for every
/// transaction in a SAVING category.
class SavingInfo {
  const SavingInfo({required this.accountId, required this.accountName, required this.isWithdrawal});

  /// Null when the saving isn't linked to an account.
  final int? accountId;
  final String? accountName;
  final bool isWithdrawal;

  factory SavingInfo.fromJson(Map<String, dynamic> json) => SavingInfo(
        accountId: json['account_id'] == null ? null : int.parse(json['account_id'].toString()),
        accountName: json['account_name'] as String?,
        isWithdrawal: json['is_withdrawal'] as bool? ?? false,
      );
}

/// `maintenance` on a transaction (MaintenanceInfo in shared-types).
class MaintenanceInfo {
  const MaintenanceInfo({required this.vehicleId, required this.vehicleName, required this.odometerKm});

  final int vehicleId;
  final String vehicleName;
  final double? odometerKm;

  factory MaintenanceInfo.fromJson(Map<String, dynamic> json) => MaintenanceInfo(
        vehicleId: int.parse(json['vehicle_id'].toString()),
        vehicleName: json['vehicle_name'] as String? ?? '',
        odometerKm: json['odometer_km'] == null ? null : double.parse(json['odometer_km'].toString()),
      );
}

class Transaction {
  const Transaction({
    required this.id,
    required this.categoryId,
    required this.description,
    required this.amount,
    required this.date,
    required this.categoryName,
    required this.categoryType,
    required this.fuel,
    required this.saving,
    this.recurringId,
    this.maintenance,
  });

  final int id;
  final int categoryId;
  final String description;
  final double amount;
  final DateTime date;
  final String? categoryName;
  final String? categoryType;

  /// Set only for fuel transactions.
  final FuelInfo? fuel;

  /// Set only for transactions in a SAVING category.
  final SavingInfo? saving;

  /// The recurring item this transaction was added from, null when typed in by hand.
  final int? recurringId;

  /// Set only for Car Maintenance transactions.
  final MaintenanceInfo? maintenance;

  bool get isIncome => categoryType == 'INCOME';
  bool get isWithdrawal => saving?.isWithdrawal ?? false;
  CategoryKind get kind => categoryKindOf(categoryType);

  Transaction copyWithFuel(FuelInfo? fuel) => Transaction(
        id: id,
        categoryId: categoryId,
        description: description,
        amount: amount,
        date: date,
        categoryName: categoryName,
        categoryType: categoryType,
        fuel: fuel,
        saving: saving,
        recurringId: recurringId,
        maintenance: maintenance,
      );

  factory Transaction.fromJson(Map<String, dynamic> json) {
    final fuel = json['fuel'];
    final saving = json['saving'];
    final maintenance = json['maintenance'];
    return Transaction(
      id: int.parse((json['transaction_id'] ?? json['id']).toString()),
      categoryId: int.parse(json['category_id'].toString()),
      description: json['description'] as String? ?? '',
      amount: double.parse(json['amount'].toString()),
      date: DateTime.parse(json['transaction_date'] as String),
      categoryName: json['category_name'] as String?,
      categoryType: json['category_type'] as String?,
      fuel: fuel == null ? null : FuelInfo.fromJson(fuel as Map<String, dynamic>),
      saving: saving == null ? null : SavingInfo.fromJson(saving as Map<String, dynamic>),
      recurringId: json['recurring_id'] == null ? null : int.parse(json['recurring_id'].toString()),
      maintenance: maintenance == null ? null : MaintenanceInfo.fromJson(maintenance as Map<String, dynamic>),
    );
  }
}

/// `saving` in a create/update request (SavingPayload in shared-types).
class SavingPayload {
  const SavingPayload({required this.accountId, required this.isWithdrawal});

  /// Null = not linked to an account (a withdrawal needs one).
  final int? accountId;
  final bool isWithdrawal;

  Map<String, dynamic> toJson() => {'account_id': accountId, 'is_withdrawal': isWithdrawal};
}

/// `fuel` in a create/update request (FuelPayload in shared-types).
class FuelPayload {
  const FuelPayload({
    required this.vehicleId,
    required this.liters,
    required this.isFull,
    this.sendTripKm = false,
    this.tripKm,
    this.previousTripKm,
  });

  final int vehicleId;
  final double liters;
  final bool isFull;

  /// On edit trip_km is always sent (null clears it); on add it's left out.
  final bool sendTripKm;
  final double? tripKm;

  /// Saved onto the car's previous fill when that fill has no km yet.
  final double? previousTripKm;

  Map<String, dynamic> toJson() => {
        'vehicle_id': vehicleId,
        'liters': liters,
        'is_full': isFull,
        if (sendTripKm) 'trip_km': tripKm,
        if (previousTripKm != null) 'previous_trip_km': previousTripKm,
      };
}

/// `maintenance` in a create/update request (MaintenancePayload in shared-types).
class MaintenancePayload {
  const MaintenancePayload({required this.vehicleId, required this.odometerKm});

  final int vehicleId;

  /// Null saves no reading (and on edit clears the saved one).
  final double? odometerKm;

  Map<String, dynamic> toJson() => {'vehicle_id': vehicleId, 'odometer_km': odometerKm};
}

/// Body for POST /api/transactions/data and PUT /api/transactions/data/:id.
class TransactionPayload {
  const TransactionPayload({
    required this.categoryId,
    required this.description,
    required this.amount,
    required this.date,
    this.fuel,
    this.saving,
    this.maintenance,
  });

  final int categoryId;
  final String description;
  final double amount;
  final DateTime date;
  final FuelPayload? fuel;
  final SavingPayload? saving;
  final MaintenancePayload? maintenance;

  Map<String, dynamic> toJson() => {
        'category_id': categoryId,
        'description': description,
        'amount': amount,
        'transaction_date': toApiDate(date),
        if (fuel != null) 'fuel': fuel!.toJson(),
        if (saving != null) 'saving': saving!.toJson(),
        if (maintenance != null) 'maintenance': maintenance!.toJson(),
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
  const TransactionPage({required this.transactions, required this.nextCursor, this.summary});
  final List<Transaction> transactions;
  final TransactionCursor? nextCursor;

  /// Totals of everything that matches the filters; only on the first page.
  final TransactionSummary? summary;

  factory TransactionPage.fromJson(Map<String, dynamic> json) {
    final rows = json['rows'] as List<dynamic>? ?? [];
    final cursorJson = json['nextCursor'] as Map<String, dynamic>?;
    final summaryJson = json['summary'] as Map<String, dynamic>?;
    return TransactionPage(
      transactions: rows
          .map((row) => Transaction.fromJson(row as Map<String, dynamic>))
          .toList(),
      nextCursor: cursorJson == null ? null : TransactionCursor.fromJson(cursorJson),
      summary: summaryJson == null ? null : TransactionSummary.fromJson(summaryJson),
    );
  }
}
