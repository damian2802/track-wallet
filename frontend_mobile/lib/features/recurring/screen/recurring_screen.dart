import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/confirm_dialog.dart';
import '../../../shared/widget/empty_state.dart';
import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../model/recurring_item.dart';
import '../provider/recurring_form_provider.dart';
import '../provider/recurring_provider.dart';
import '../widget/recurring_tile.dart';
import 'recurring_form_sheet.dart';

class RecurringScreen extends StatelessWidget {
  const RecurringScreen({super.key});

  // Opens the add/edit sheet with its own scoped form provider. A save hands
  // the returned item to the list provider, so the list never refetches.
  void _openForm(BuildContext context, {RecurringItem? existing}) {
    final list = context.read<RecurringProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => RecurringFormProvider(existing: existing, onSaved: list.placeItem)..loadOptions(),
        child: const RecurringFormSheet(),
      ),
    );
  }

  Future<void> _toggleActive(BuildContext context, RecurringProvider list, RecurringItem item) async {
    final switched = await list.handleToggleActive(item);
    if (!switched && context.mounted && list.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(list.errorMessage!)));
    }
  }

  Future<bool> _confirmDelete(BuildContext context, RecurringProvider list, RecurringItem item) async {
    final confirmed = await showDialog<bool>(
          context: context,
          builder: (dialogContext) => ConfirmDialog(
            title: 'Delete "${item.description}"?',
            message: 'Transactions it already added are kept.',
            confirmLabel: 'Delete',
            onConfirm: () => Navigator.pop(dialogContext, true),
            onCancel: () => Navigator.pop(dialogContext, false),
          ),
        ) ??
        false;
    if (!confirmed) return false;

    final deleted = await list.handleDelete(item.id);
    if (!deleted && context.mounted && list.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(list.errorMessage!)));
    }
    return deleted;
  }

  @override
  Widget build(BuildContext context) {
    final list = context.watch<RecurringProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Recurring')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: list.isLoading ? null : () => _openForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Add recurring'),
      ),
      body: RefreshIndicator(
        onRefresh: list.load,
        child: _body(context, list),
      ),
    );
  }

  Widget _body(BuildContext context, RecurringProvider list) {
    if (list.isLoading && list.items.isEmpty) {
      return const LoadingIndicator();
    }

    // ListViews keep pull-to-refresh working on the error/empty states.
    if (list.errorMessage != null && list.items.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 160),
          ErrorRetry(message: list.errorMessage!, onRetry: list.load),
        ],
      );
    }

    if (list.items.isEmpty) {
      return ListView(
        children: const [
          SizedBox(height: 160),
          EmptyState(
            message: 'Nothing repeats yet. Add things that come back every month or year, like your '
                'phone bill, a loan payment or your salary, and they are added to your transactions '
                'automatically on their day.',
          ),
        ],
      );
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
      children: [
        for (final row in list.rows)
          RecurringTile(
            id: row.item.id,
            title: row.title,
            subtitle: row.subtitle,
            amountLabel: row.amountLabel,
            nextLabel: row.nextLabel,
            kind: row.kind,
            statusLabel: row.statusLabel,
            isActive: row.item.active,
            canToggle: row.canToggle,
            isToggling: list.togglingId != null,
            onTap: () => _openForm(context, existing: row.item),
            onToggleActive: () => _toggleActive(context, list, row.item),
            onConfirmDelete: () => _confirmDelete(context, list, row.item),
            onDismissed: () => list.removeItem(row.item.id),
          ),
      ],
    );
  }
}
