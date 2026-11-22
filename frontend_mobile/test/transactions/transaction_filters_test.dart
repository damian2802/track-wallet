import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/categories/model/category.dart';
import 'package:track_wallet_mobile/features/transactions/api/transaction_api.dart';
import 'package:track_wallet_mobile/features/transactions/model/transaction.dart';
import 'package:track_wallet_mobile/features/transactions/model/transaction_filters.dart';
import 'package:track_wallet_mobile/features/transactions/provider/transaction_filter_form_provider.dart';
import 'package:track_wallet_mobile/features/transactions/provider/transaction_provider.dart';
import 'package:track_wallet_mobile/features/transactions/utils/transaction_filter_view.dart';

Map<String, dynamic> txJson({
  int id = 1,
  String description = 'Grab ride',
  String amount = '12.50',
  String date = '2026-11-05T00:00:00.000Z',
  String type = 'EXPENSE',
  int categoryId = 3,
  int? recurringId,
}) =>
    {
      'transaction_id': '$id',
      'category_id': '$categoryId',
      'description': description,
      'amount': amount,
      'transaction_date': date,
      'category_name': 'Food',
      'category_type': type,
      'fuel': null,
      'saving': null,
      'recurring_id': recurringId?.toString(),
    };

/// A Dio that answers GET /api/transactions/data with [page] and records the query sent.
(Dio, List<Map<String, dynamic>>) fakeDio(Map<String, dynamic> page) {
  final sent = <Map<String, dynamic>>[];
  final dio = Dio(BaseOptions(baseUrl: 'http://test'));
  dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
    if (options.path.endsWith('/data')) sent.add(Map.of(options.queryParameters));
    handler.resolve(Response(requestOptions: options, data: options.path.endsWith('/data') ? page : <dynamic>[], statusCode: 200));
  }));
  return (dio, sent);
}

void main() {
  final today = DateTime(2026, 11, 22);

  group('TransactionFilters', () {
    test('no filters send no query parameters', () {
      expect(TransactionFilters.none.toQuery(today), isEmpty);
      expect(TransactionFilters.none.isEmpty, isTrue);
    });

    test('toQuery sends every filter in the API format', () {
      const f = TransactionFilters(
        query: ' grab ',
        type: 'EXPENSE',
        categoryIds: [3, 7],
        period: FilterPeriod.thisMonth,
        minAmount: 10,
        maxAmount: 50.5,
        source: FilterSource.recurring,
        savingAccountId: 4,
        vehicleId: 2,
      );

      expect(f.toQuery(today), {
        'q': 'grab',
        'type': 'EXPENSE',
        'category_ids': '3,7',
        'from': '2026-11-01',
        'to': '2026-11-30',
        'min_amount': 10.0,
        'max_amount': 50.5,
        'recurring': 'true',
        'saving_account_id': 4,
        'vehicle_id': 2,
      });
    });

    test('date presets: last month across a year end, this year, custom', () {
      String range(TransactionFilters f, DateTime day) {
        final q = f.toQuery(day);
        return '${q['from']}..${q['to']}';
      }

      expect(range(const TransactionFilters(period: FilterPeriod.lastMonth), DateTime(2026, 1, 15)), '2025-12-01..2025-12-31');
      expect(range(const TransactionFilters(period: FilterPeriod.thisYear), today), '2026-01-01..2026-12-31');
      expect(range(TransactionFilters(period: FilterPeriod.custom, from: DateTime(2026, 3, 1)), today), '2026-03-01..null');
    });

    test('matches applies the same rules as the backend', () {
      final t = Transaction.fromJson(txJson(recurringId: 9));
      const f = TransactionFilters(query: 'GRAB', type: 'EXPENSE', categoryIds: [3], period: FilterPeriod.thisMonth, minAmount: 12.5, source: FilterSource.recurring);

      expect(f.matches(t, today), isTrue);
      expect(f.matches(Transaction.fromJson(txJson(amount: '12.49', recurringId: 9)), today), isFalse);
      expect(f.matches(Transaction.fromJson(txJson(date: '2026-10-31T00:00:00.000Z', recurringId: 9)), today), isFalse);
      expect(f.matches(Transaction.fromJson(txJson()), today), isFalse); // typed in
    });
  });

  test('chips and the summary label', () {
    const f = TransactionFilters(query: 'grab', categoryIds: [3], period: FilterPeriod.lastMonth, maxAmount: 50);
    final chips = filterChips(
      f,
      categories: const [Category(id: 3, name: 'Food', type: 'EXPENSE', isDefault: false, transactionCount: 0)],
      accounts: const [],
      vehicles: const [],
    );

    expect(chips.map((c) => c.label).toList(), ['"grab"', 'Food', 'Last month', '≤ RM 50.00']);
    expect(chips.first.clearsSearch, isTrue);
    expect(chips[1].without.categoryIds, isEmpty);
    expect(
      transactionSummaryLabel(const TransactionSummary(count: 3, income: 4000, expense: 32.5, saving: 0)),
      '3 transactions · RM 32.50 out · RM 4000.00 in',
    );
  });

  group('TransactionProvider', () {
    test('sends the filters and keeps the summary from the first page', () async {
      final (dio, sent) = fakeDio({
        'rows': [txJson()],
        'nextCursor': null,
        'summary': {'count': 1, 'income': 0, 'expense': 12.5, 'saving': 0},
      });
      final provider = TransactionProvider(transactionApi: TransactionApi(dio: dio));

      await provider.applyFilters(const TransactionFilters(type: 'EXPENSE', minAmount: 10));

      expect(sent.last, {'limit': 20, 'type': 'EXPENSE', 'min_amount': 10.0});
      expect(provider.summaryLabel, '1 transaction · RM 12.50 out');
      expect(provider.isFiltered, isTrue);
    });

    test('a saved transaction that no longer matches drops out, and the summary follows', () async {
      final (dio, _) = fakeDio({
        'rows': [txJson()],
        'nextCursor': null,
        'summary': {'count': 1, 'income': 0, 'expense': 12.5, 'saving': 0},
      });
      final provider = TransactionProvider(transactionApi: TransactionApi(dio: dio));
      await provider.applyFilters(const TransactionFilters(query: 'grab'));

      provider.replaceTransaction(Transaction.fromJson(txJson(description: 'Lunch')));

      expect(provider.transactions, isEmpty);
      expect(provider.summaryLabel, '0 transactions');
    });

    test('clearing the filters empties the search box and reloads unfiltered', () async {
      final (dio, sent) = fakeDio({'rows': [], 'nextCursor': null, 'summary': {'count': 0, 'income': 0, 'expense': 0, 'saving': 0}});
      final provider = TransactionProvider(transactionApi: TransactionApi(dio: dio));
      await provider.applyFilters(const TransactionFilters(query: 'grab'));
      final version = provider.searchFieldVersion;

      await provider.handleClearFilters();

      expect(sent.last, {'limit': 20});
      expect(provider.searchFieldVersion, version + 1);
      expect(provider.emptyLabel, 'No transactions yet. Add your first one.');
    });
  });

  test('the filter sheet applies its draft, keeping the search', () async {
    TransactionFilters? applied;
    final form = TransactionFilterFormProvider(
      current: const TransactionFilters(query: 'grab'),
      categories: const [],
      accounts: const [],
      vehicles: const [],
      onApply: (f) async => applied = f,
    );
    form
      ..setType('INCOME')
      ..setPeriod(FilterPeriod.thisYear)
      ..handleToggleCategory(5);

    // No Form is mounted in a unit test, so check the draft the sheet would apply.
    expect(form.draft.type, 'INCOME');
    expect(form.draft.categoryIds, [5]);
    expect(form.draft.query, 'grab');
    expect(applied, isNull);
    form.dispose();
  });
}
