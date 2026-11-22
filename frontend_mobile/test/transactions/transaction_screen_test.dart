import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:track_wallet_mobile/core/theme/app_theme.dart';
import 'package:track_wallet_mobile/features/transactions/api/transaction_api.dart';
import 'package:track_wallet_mobile/features/transactions/model/transaction_filters.dart';
import 'package:track_wallet_mobile/features/transactions/provider/transaction_provider.dart';
import 'package:track_wallet_mobile/features/transactions/screen/transaction_screen.dart';

import 'transaction_filters_test.dart' show fakeDio, txJson;

void main() {
  testWidgets('a filtered list fits a phone: search, filter badge, chips and summary', (tester) async {
    tester.view.physicalSize = const Size(1080, 2340); // 360 x 780 logical
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);

    final (dio, _) = fakeDio({
      'rows': [txJson(), txJson(id: 2, description: 'Grab food', date: '2026-11-04T00:00:00.000Z')],
      'nextCursor': null,
      'summary': {'count': 2, 'income': 0, 'expense': 25, 'saving': 0},
    });
    final provider = TransactionProvider(transactionApi: TransactionApi(dio: dio));
    await tester.runAsync(
      () => provider.applyFilters(const TransactionFilters(query: 'grab', type: 'EXPENSE', period: FilterPeriod.thisMonth)),
    );

    await tester.pumpWidget(ChangeNotifierProvider.value(
      value: provider,
      child: MaterialApp(theme: AppTheme.light, home: const TransactionScreen()),
    ));
    await tester.pump();

    expect(find.text('"grab"'), findsOneWidget);
    expect(find.text('This month'), findsOneWidget);
    expect(find.text('Clear all'), findsOneWidget);
    expect(find.text('2 transactions · RM 25.00 out'), findsOneWidget);
    expect(find.text('Grab food'), findsOneWidget);
    // The badge on the filter button counts the chips.
    expect(find.text('3'), findsOneWidget);
  });
}
