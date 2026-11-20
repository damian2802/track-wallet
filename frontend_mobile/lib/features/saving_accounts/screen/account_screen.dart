import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/empty_state.dart';
import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../../../shared/widget/stat_grid.dart';
import '../model/saving_account.dart';
import '../provider/account_detail_provider.dart';
import '../provider/account_form_provider.dart';
import '../provider/account_provider.dart';
import '../widget/account_tile.dart';
import 'account_detail_screen.dart';
import 'account_form_sheet.dart';

/// The user's saving accounts (ASNB, Moomoo, BSN...) with totals on top.
class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});

  // Opens the add/edit sheet with its own scoped form provider. A save hands
  // the returned account to the list provider, so the list never refetches.
  void _openForm(BuildContext context, {SavingAccount? existing}) {
    final list = context.read<AccountProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => AccountFormProvider(
          existing: existing,
          onSaved: list.placeAccount,
          onDeleted: list.removeAccount,
        ),
        child: const AccountFormSheet(),
      ),
    );
  }

  void _openDetail(BuildContext context, SavingAccount account) {
    final list = context.read<AccountProvider>();
    Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => ChangeNotifierProvider(
          create: (_) => AccountDetailProvider(account: account, onAccountChanged: list.placeAccount)..load(),
          child: const AccountDetailScreen(),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final list = context.watch<AccountProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Accounts')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: list.isLoading ? null : () => _openForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Add account'),
      ),
      body: RefreshIndicator(
        onRefresh: list.load,
        child: _body(context, list),
      ),
    );
  }

  Widget _body(BuildContext context, AccountProvider list) {
    if (list.isLoading && list.accounts.isEmpty) {
      return const LoadingIndicator();
    }

    // ListViews keep pull-to-refresh working on the error/empty states.
    if (list.errorMessage != null && list.accounts.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 160),
          ErrorRetry(message: list.errorMessage!, onRetry: list.load),
        ],
      );
    }

    if (list.accounts.isEmpty) {
      return ListView(
        children: const [
          SizedBox(height: 160),
          EmptyState(
            message: 'No accounts yet. Add the places you put money away (ASNB, Moomoo, BSN...), then pick '
                'a Saving category when you add a transaction to deposit into or withdraw from one.',
          ),
        ],
      );
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
      children: [
        StatGrid(items: list.totalItems),
        const SizedBox(height: 16),
        for (final row in list.rows)
          AccountTile(
            key: ValueKey(row.account.id),
            name: row.account.name,
            summary: row.summary,
            valueLabel: row.valueLabel,
            gainLabel: row.gainLabel,
            trend: row.trend,
            isArchived: row.account.archived,
            onTap: () => _openDetail(context, row.account),
            onEdit: () => _openForm(context, existing: row.account),
          ),
      ],
    );
  }
}
