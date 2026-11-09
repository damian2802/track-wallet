import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/empty_state.dart';
import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../model/category.dart';
import '../provider/category_delete_provider.dart';
import '../provider/category_form_provider.dart';
import '../provider/category_provider.dart';
import '../widget/category_section_header.dart';
import '../widget/category_tile.dart';
import 'category_delete_dialog.dart';
import 'category_form_sheet.dart';

class CategoryScreen extends StatelessWidget {
  const CategoryScreen({super.key});

  // Opens the add/edit sheet with its own scoped form provider. A save hands
  // the returned category to the list provider, so the list never refetches.
  void _openForm(BuildContext context, {Category? existing}) {
    final list = context.read<CategoryProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => CategoryFormProvider(existing: existing, onSaved: list.placeCategory),
        child: const CategoryFormSheet(),
      ),
    );
  }

  void _openDelete(BuildContext context, Category category) {
    final list = context.read<CategoryProvider>();
    showDialog<void>(
      context: context,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => CategoryDeleteProvider(
          target: category,
          categories: list.categories,
          onDeleted: list.removeCategory,
        ),
        child: const CategoryDeleteDialog(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final list = context.watch<CategoryProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Categories')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: list.isLoading ? null : () => _openForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Add'),
      ),
      body: RefreshIndicator(
        onRefresh: list.load,
        child: _body(context, list),
      ),
    );
  }

  Widget _body(BuildContext context, CategoryProvider list) {
    if (list.isLoading && list.categories.isEmpty) {
      return const LoadingIndicator();
    }

    // ListView keeps pull-to-refresh working on the error state.
    if (list.errorMessage != null && list.categories.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 160),
          ErrorRetry(message: list.errorMessage!, onRetry: list.load),
        ],
      );
    }

    return ListView(
      // Bottom padding keeps the last row clear of the floating button.
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
      children: [
        for (final section in list.sections) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 8, 4, 8),
            child: CategorySectionHeader(kind: section.kind, label: section.label),
          ),
          if (section.rows.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: EmptyState(message: section.emptyLabel),
            ),
          for (final row in section.rows)
            CategoryTile(
              key: ValueKey(row.category.id),
              name: row.category.name,
              subtitle: row.subtitle,
              isDefault: row.category.isDefault,
              onTap: () => _openForm(context, existing: row.category),
              onDelete: row.canDelete ? () => _openDelete(context, row.category) : null,
            ),
          const SizedBox(height: 8),
        ],
      ],
    );
  }
}
