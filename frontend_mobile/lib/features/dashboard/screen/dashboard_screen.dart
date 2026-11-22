import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../../../shared/widget/month_filter.dart';
import '../../../shared/widget/page_dots.dart';
import '../../../shared/widget/stat_grid.dart';
import '../../authentication/provider/auth_provider.dart';
import '../provider/dashboard_provider.dart';
import '../widget/account_summary_list.dart';
import '../widget/category_breakdown_list.dart';
import '../widget/category_donut.dart';
import '../widget/dashboard_section.dart';
import '../widget/dashboard_summary.dart';
import '../widget/nav_card.dart';
import '../widget/upcoming_list.dart';

/// The top half of the screen is a swipeable set of dashboard pages (totals,
/// by category, upcoming, accounts, vehicles); the bottom half always shows
/// the links to the other screens.
class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final dashboard = context.watch<DashboardProvider>();
    final pages = _pages(context, dashboard);
    final pageIndex = math.min(dashboard.pageIndex, pages.length - 1);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('TrackWallet'),
        actions: [
          IconButton(
            tooltip: 'Log out',
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await context.read<AuthProvider>().logout();
              if (!context.mounted) return;
              Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
            },
          ),
        ],
      ),
      body: LayoutBuilder(
        builder: (context, constraints) => Column(
          children: [
            SizedBox(
              height: constraints.maxHeight * 0.5,
              child: Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                    child: Text(
                      'Welcome, ${auth.userName ?? 'User'}!',
                      style: theme.textTheme.titleMedium,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: MonthFilter(
                      monthLabel: dashboard.monthLabel,
                      toggleLabel: dashboard.toggleLabel,
                      onPrevious: dashboard.canGoToPreviousMonth ? dashboard.handlePreviousMonth : null,
                      onNext: dashboard.canGoToNextMonth ? dashboard.handleNextMonth : null,
                      onToggle: dashboard.handleToggleAllTime,
                    ),
                  ),
                  Expanded(
                    child: PageView(
                      onPageChanged: dashboard.setPageIndex,
                      children: [
                        for (final page in pages)
                          RefreshIndicator(
                            onRefresh: dashboard.loadDashboardData,
                            child: ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 8), children: [page]),
                          ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: PageDots(count: pages.length, index: pageIndex),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                children: [
                  NavCard(
                    icon: Icons.receipt_long,
                    title: 'Transactions',
                    subtitle: 'Your income, expenses and savings',
                    onTap: () => Navigator.pushNamed(context, '/transactions'),
                  ),
                  NavCard(
                    icon: Icons.event_repeat,
                    title: 'Recurring',
                    subtitle: 'Bills, subscriptions and salary added automatically',
                    onTap: () => Navigator.pushNamed(context, '/recurring'),
                  ),
                  NavCard(
                    icon: Icons.category,
                    title: 'Categories',
                    subtitle: 'Add, rename and delete your categories',
                    onTap: () => Navigator.pushNamed(context, '/categories'),
                  ),
                  NavCard(
                    icon: Icons.local_gas_station,
                    title: 'Vehicles',
                    subtitle: 'Your cars, fuel economy and cost per km',
                    onTap: () => Navigator.pushNamed(context, '/vehicles'),
                  ),
                  NavCard(
                    icon: Icons.savings,
                    title: 'Accounts',
                    subtitle: 'ASNB, Moomoo, BSN: what you put in and what it is worth',
                    onTap: () => Navigator.pushNamed(context, '/accounts'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// The swipeable pages; a section without data (no recurring items, accounts
  /// or cars) gets no page.
  List<Widget> _pages(BuildContext context, DashboardProvider dashboard) {
    final errorStyle = TextStyle(color: Theme.of(context).colorScheme.error);

    return [
      _summary(context, dashboard),
      DashboardSection(
        title: 'By category',
        note: dashboard.breakdownNote,
        trailing: SegmentedButton<String>(
          style: const ButtonStyle(visualDensity: VisualDensity.compact),
          showSelectedIcon: false,
          segments: [
            for (final o in dashboard.breakdownTypeOptions) ButtonSegment(value: o.value, label: Text(o.label)),
          ],
          selected: {dashboard.breakdownType},
          onSelectionChanged: (selection) => dashboard.handleBreakdownType(selection.first),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (dashboard.breakdownError != null) Text(dashboard.breakdownError!, style: errorStyle),
            if (!dashboard.hasBreakdownData && dashboard.breakdownError == null) const LoadingIndicator(),
            if (dashboard.isBreakdownEmpty) Text(dashboard.breakdownEmptyLabel),
            if (dashboard.breakdownRows.isNotEmpty) ...[
              Center(
                child: SizedBox(
                  width: 150,
                  child: CategoryDonut(
                    slices: dashboard.donutSlices,
                    centerValue: dashboard.donutCenterValue,
                    centerLabel: dashboard.donutCenterLabel,
                    semanticsLabel: 'By category, ${dashboard.breakdownNote}',
                    onTapAt: dashboard.handleDonutTap,
                  ),
                ),
              ),
              const SizedBox(height: 12),
              CategoryBreakdownList(rows: dashboard.breakdownRows, onSelect: dashboard.handleSelectSlice),
            ],
          ],
        ),
      ),
      if (dashboard.hasUpcoming || dashboard.upcomingError != null)
        DashboardSection(
          title: 'Upcoming',
          note: dashboard.upcomingNote,
          actionLabel: 'All recurring',
          onAction: () => Navigator.pushNamed(context, '/recurring'),
          child: dashboard.upcomingError != null
              ? Text(dashboard.upcomingError!, style: errorStyle)
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    StatGrid(items: dashboard.upcomingTotalItems),
                    const SizedBox(height: 8),
                    UpcomingList(rows: dashboard.upcomingRows, emptyLabel: dashboard.upcomingEmptyLabel),
                  ],
                ),
        ),
      if (dashboard.hasAccounts)
        DashboardSection(
          title: 'Accounts',
          note: 'Values are always up to today',
          actionLabel: 'All accounts',
          onAction: () => Navigator.pushNamed(context, '/accounts'),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              StatGrid(items: dashboard.accountTotalItems),
              const SizedBox(height: 8),
              AccountSummaryList(rows: dashboard.accountRows),
            ],
          ),
        ),
      if (dashboard.hasVehicles)
        DashboardSection(
          title: 'Vehicles',
          note: dashboard.fuelNote,
          actionLabel: 'Per car',
          onAction: () => Navigator.pushNamed(context, '/vehicles'),
          child: StatGrid(items: dashboard.fuelItems),
        ),
    ];
  }

  Widget _summary(BuildContext context, DashboardProvider dashboard) {
    if (dashboard.isLoading && dashboard.data == null) {
      return const Padding(padding: EdgeInsets.symmetric(vertical: 32), child: LoadingIndicator());
    }

    if (dashboard.hasError) {
      return Card(
        color: Theme.of(context).colorScheme.errorContainer,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: ErrorRetry(
            message: dashboard.errorMessage ?? 'Failed to load data',
            onRetry: dashboard.loadDashboardData,
            retryLabel: 'Retry',
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        DashboardSummary(
          incomeLabel: dashboard.incomeLabel,
          expenseLabel: dashboard.expenseLabel,
          savingLabel: dashboard.savingLabel,
          balanceLabel: dashboard.balanceLabel,
          netWorthLabel: dashboard.netWorthLabel,
        ),
        if (dashboard.sectionsError != null)
          Text(dashboard.sectionsError!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
      ],
    );
  }
}
