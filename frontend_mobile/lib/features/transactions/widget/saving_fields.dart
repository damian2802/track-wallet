import 'package:flutter/material.dart';

/// Deposit/Withdraw and Account fields, shown under the category when a
/// Saving category is picked. Pure UI: values come in as params.
class SavingFields extends StatelessWidget {
  const SavingFields({
    super.key,
    required this.isWithdrawal,
    required this.onIsWithdrawalChanged,
    required this.accountOptions,
    required this.accountId,
    required this.onAccountChanged,
    required this.noAccounts,
    required this.isSubmitting,
  });

  final bool isWithdrawal;
  final ValueChanged<bool> onIsWithdrawalChanged;

  /// The first entry (id null) is "None".
  final List<({int? id, String label})> accountOptions;
  final int? accountId;
  final ValueChanged<int?> onAccountChanged;
  final bool noAccounts;
  final bool isSubmitting;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SegmentedButton<bool>(
          segments: const [
            ButtonSegment(value: false, label: Text('Deposit'), icon: Icon(Icons.south_east)),
            ButtonSegment(value: true, label: Text('Withdraw'), icon: Icon(Icons.north_west)),
          ],
          selected: {isWithdrawal},
          onSelectionChanged: isSubmitting ? null : (selection) => onIsWithdrawalChanged(selection.first),
        ),
        const SizedBox(height: 16),
        DropdownButtonFormField<int?>(
          initialValue: accountId,
          decoration: const InputDecoration(labelText: 'Account'),
          items: [
            for (final option in accountOptions)
              DropdownMenuItem<int?>(value: option.id, child: Text(option.label)),
          ],
          onChanged: isSubmitting ? null : onAccountChanged,
        ),
        if (noAccounts) ...[
          const SizedBox(height: 4),
          Text(
            'No accounts yet. Add ASNB, Moomoo, BSN... on the Accounts screen.',
            style: theme.textTheme.bodySmall,
          ),
        ],
      ],
    );
  }
}
