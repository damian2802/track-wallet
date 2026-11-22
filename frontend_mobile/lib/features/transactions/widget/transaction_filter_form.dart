import 'package:flutter/material.dart';

import '../model/transaction_filters.dart';

/// Pure filter sheet content. All state, options and validators come in as params.
class TransactionFilterForm extends StatelessWidget {
  const TransactionFilterForm({
    super.key,
    required this.formKey,
    required this.typeOptions,
    required this.type,
    required this.onTypeChanged,
    required this.categoryGroups,
    required this.onToggleCategory,
    required this.periodOptions,
    required this.period,
    required this.onPeriodChanged,
    required this.showCustomDates,
    required this.fromLabel,
    required this.toLabel,
    required this.onPickFrom,
    required this.onPickTo,
    required this.minController,
    required this.maxController,
    required this.amountValidator,
    required this.sourceOptions,
    required this.source,
    required this.onSourceChanged,
    required this.accountOptions,
    required this.accountId,
    required this.onAccountChanged,
    required this.carOptions,
    required this.carId,
    required this.onCarChanged,
    required this.onReset,
    required this.onApply,
    required this.onClose,
  });

  final GlobalKey<FormState> formKey;
  final List<({String? value, String label})> typeOptions;
  final String? type;
  final ValueChanged<String?> onTypeChanged;
  final List<({String label, List<({int id, String name, bool isChecked})> categories})> categoryGroups;
  final ValueChanged<int> onToggleCategory;
  final List<({FilterPeriod value, String label})> periodOptions;
  final FilterPeriod period;
  final ValueChanged<FilterPeriod?> onPeriodChanged;
  final bool showCustomDates;
  final String fromLabel;
  final String toLabel;
  final VoidCallback onPickFrom;
  final VoidCallback onPickTo;
  final TextEditingController minController;
  final TextEditingController maxController;
  final FormFieldValidator<String> amountValidator;
  final List<({FilterSource value, String label})> sourceOptions;
  final FilterSource source;
  final ValueChanged<FilterSource?> onSourceChanged;
  final List<({int? id, String label})> accountOptions;
  final int? accountId;
  final ValueChanged<int?> onAccountChanged;
  final List<({int? id, String label})> carOptions;
  final int? carId;
  final ValueChanged<int?> onCarChanged;
  final VoidCallback onReset;
  final VoidCallback onApply;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Form(
      key: formKey,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header stays put while the filters below scroll.
          Row(
            children: [
              Expanded(child: Text('Filter transactions', style: theme.textTheme.titleLarge)),
              TextButton(onPressed: onReset, child: const Text('Reset')),
              IconButton(onPressed: onClose, icon: const Icon(Icons.close), tooltip: 'Close'),
            ],
          ),
          const SizedBox(height: 12),
          Flexible(
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
            DropdownButtonFormField<String?>(
              initialValue: type,
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'Type'),
              items: [for (final o in typeOptions) DropdownMenuItem<String?>(value: o.value, child: Text(o.label))],
              onChanged: onTypeChanged,
            ),
            const SizedBox(height: 16),
            Text('Categories', style: theme.textTheme.titleSmall),
            for (final group in categoryGroups) ...[
              Padding(
                padding: const EdgeInsets.only(top: 8, bottom: 4),
                child: Text(group.label, style: theme.textTheme.labelMedium?.copyWith(color: theme.colorScheme.primary)),
              ),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final c in group.categories)
                    FilterChip(label: Text(c.name), selected: c.isChecked, onSelected: (_) => onToggleCategory(c.id)),
                ],
              ),
            ],
            const SizedBox(height: 16),
            DropdownButtonFormField<FilterPeriod>(
              initialValue: period,
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'Dates'),
              items: [for (final o in periodOptions) DropdownMenuItem(value: o.value, child: Text(o.label))],
              onChanged: onPeriodChanged,
            ),
            if (showCustomDates) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(onPressed: onPickFrom, icon: const Icon(Icons.event), label: Text('From $fromLabel')),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(onPressed: onPickTo, icon: const Icon(Icons.event), label: Text('To $toLabel')),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: minController,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    decoration: const InputDecoration(labelText: 'Min', prefixText: 'RM '),
                    validator: amountValidator,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextFormField(
                    controller: maxController,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    decoration: const InputDecoration(labelText: 'Max', prefixText: 'RM '),
                    validator: amountValidator,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<FilterSource>(
              initialValue: source,
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'Added'),
              items: [for (final o in sourceOptions) DropdownMenuItem(value: o.value, child: Text(o.label))],
              onChanged: onSourceChanged,
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<int?>(
                    initialValue: accountId,
                    isExpanded: true,
                    decoration: const InputDecoration(labelText: 'Account'),
                    items: [for (final o in accountOptions) DropdownMenuItem<int?>(value: o.id, child: Text(o.label))],
                    onChanged: onAccountChanged,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: DropdownButtonFormField<int?>(
                    initialValue: carId,
                    isExpanded: true,
                    decoration: const InputDecoration(labelText: 'Car'),
                    items: [for (final o in carOptions) DropdownMenuItem<int?>(value: o.id, child: Text(o.label))],
                    onChanged: onCarChanged,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            FilledButton(onPressed: onApply, child: const Text('Apply filters')),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
