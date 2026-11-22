import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:track_wallet_mobile/core/theme/app_theme.dart';
import 'package:track_wallet_mobile/features/authentication/provider/auth_provider.dart';
import 'package:track_wallet_mobile/features/dashboard/api/dashboard_api.dart';
import 'package:track_wallet_mobile/features/dashboard/model/category_breakdown.dart';
import 'package:track_wallet_mobile/features/dashboard/provider/dashboard_provider.dart';
import 'package:track_wallet_mobile/features/dashboard/screen/dashboard_screen.dart';
import 'package:track_wallet_mobile/features/dashboard/utils/category_chart.dart';

Map<String, dynamic> breakdownJson({int otherCount = 0}) => {
      'type': 'EXPENSE',
      'month': null,
      'total': 1000 + otherCount * 10,
      'categories': [
        {'category_id': '3', 'category_name': 'Food & Drinks', 'total': 600, 'transaction_count': 20, 'share': 60, 'color_slot': 3},
        {'category_id': '1', 'category_name': 'Subscription', 'total': 400, 'transaction_count': 2, 'share': 40, 'color_slot': 1},
        for (var i = 0; i < otherCount; i++)
          {'category_id': '${20 + i}', 'category_name': 'Extra $i', 'total': 10, 'transaction_count': 1, 'share': 1, 'color_slot': null},
      ],
    };

/// A Dio that answers the dashboard's requests with canned JSON.
Dio fakeDio() {
  final dio = Dio(BaseOptions(baseUrl: 'http://test'));
  dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
    final data = switch (options.path) {
      '/api/dashboard' => {'total_income': 4000, 'total_expense': 1000, 'total_saving': 300, 'total_balance': 2700, 'net_worth': 9000},
      '/api/dashboard/categories' => breakdownJson(),
      '/api/recurring/upcoming' => {'items': [], 'month': '2026-11-01', 'month_income': 0, 'month_expense': 0, 'month_saving': 0},
      _ => <dynamic>[], // saving accounts, vehicles
    };
    handler.resolve(Response(requestOptions: options, data: data, statusCode: 200));
  }));
  return dio;
}

void main() {
  group('category chart', () {
    final data = CategoryBreakdown.fromJson(breakdownJson(otherCount: 2));

    test('one slice per coloured category, largest first, then a grey Other', () {
      final slices = toDonutSlices(data);

      expect(slices.map((s) => (s.id, s.label, s.colorSlot)).toList(), [
        (3, 'Food & Drinks', 3),
        (1, 'Subscription', 1),
        (otherSliceId, 'Other', null),
      ]);
      expect(slices.first.start, 0);
      expect(slices.fold<double>(0, (sum, s) => sum + s.sweep), closeTo(1, 1e-9));
    });

    test('list rows keep every category, pointing past-8th ones at Other', () {
      final rows = toBreakdownRows(data);

      expect(rows.map((r) => r.label).toList(), ['Food & Drinks', 'Subscription', 'Extra 0', 'Extra 1']);
      expect([rows[0].amountLabel, rows[0].shareLabel, rows[0].countLabel], ['RM 600.00', '60%', '20 transactions']);
      expect(rows[2].sliceId, otherSliceId);
    });

    test('sliceAt finds the slice under a tap, clockwise from 12 o\'clock', () {
      final slices = toDonutSlices(CategoryBreakdown.fromJson(breakdownJson()));

      expect(sliceAt(slices, 0.5, -0.8), 3); // upper right: Food (first 60%)
      expect(sliceAt(slices, -0.9, -0.1), 1); // left: Subscription
      expect(sliceAt(slices, 0, 0), isNull); // the hole
    });

    test('no slices for an empty period', () {
      expect(toDonutSlices(CategoryBreakdown.fromJson({'type': 'EXPENSE', 'total': 0, 'categories': []})), isEmpty);
    });
  });

  testWidgets('the dashboard fits a phone: swipeable top half, links below, donut on page 2', (tester) async {
    tester.view.physicalSize = const Size(1080, 2340); // 360 x 780 logical
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);

    final dashboard = DashboardProvider(api: DashboardApi(dio: fakeDio()));
    await tester.pumpWidget(MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider.value(value: dashboard),
      ],
      child: MaterialApp(theme: AppTheme.light, home: const DashboardScreen()),
    ));
    // Real async (Dio) runs outside the test's fake clock.
    await tester.runAsync(dashboard.loadDashboardData);
    await tester.pump();

    // Bottom half: the links are on screen without scrolling.
    expect(find.text('Transactions'), findsOneWidget);
    expect(find.text('Recurring'), findsOneWidget);
    expect(find.text('Income'), findsOneWidget);

    await tester.drag(find.byType(PageView), const Offset(-400, 0));
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('By category'), findsOneWidget);
    expect(find.text('Food & Drinks'), findsOneWidget);
    expect(dashboard.pageIndex, 1);
    await expectLater(find.byType(DashboardScreen), matchesGoldenFile('goldens/dashboard_by_category.png'));

    // The list sits under the donut, inside the page's own scroll.
    await tester.ensureVisible(find.text('Subscription'));
    await tester.pump();
    await tester.tap(find.text('Subscription'));
    await tester.pump();
    expect(dashboard.donutCenterLabel, 'Subscription · 40%');
  });
}
