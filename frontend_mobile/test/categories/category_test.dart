import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/categories/api/category_api.dart';
import 'package:track_wallet_mobile/features/categories/model/category.dart';
import 'package:track_wallet_mobile/features/categories/provider/category_delete_provider.dart';
import 'package:track_wallet_mobile/features/categories/provider/category_provider.dart';
import 'package:track_wallet_mobile/features/categories/utils/category_view.dart';

Category cat(int id, String name, String type, {bool isDefault = false, int count = 0}) =>
    Category(id: id, name: name, type: type, isDefault: isDefault, transactionCount: count);

/// Records the delete call and returns a canned response instead of calling the server.
class FakeCategoryApi extends CategoryApi {
  FakeCategoryApi(this.response) : super();

  final CategoryDeletion response;
  ({int id, int? reassignTo, bool deleteTransactions})? lastDelete;

  @override
  Future<CategoryDeletion> deleteCategory(int id, {int? reassignTo, bool deleteTransactions = false}) async {
    lastDelete = (id: id, reassignTo: reassignTo, deleteTransactions: deleteTransactions);
    return response;
  }
}

void main() {
  group('Category.fromJson', () {
    test('parses the /api/categories row, with string ids from BIGINT', () {
      final c = Category.fromJson({
        'id': '7',
        'category_name': 'Saving',
        'category_type': 'SAVING',
        'default_value': true,
        'transaction_count': 3,
      });

      expect(c.id, 7);
      expect(c.name, 'Saving');
      expect(c.kind, CategoryKind.saving);
      expect(c.isDefault, isTrue);
      expect(c.transactionCount, 3);
    });

    test('parses a delete response', () {
      final d = CategoryDeletion.fromJson({
        'category_id': '9',
        'reassigned_to': '4',
        'moved_transaction_ids': ['11', '12'],
        'deleted_transaction_ids': [],
      });

      expect(d.categoryId, 9);
      expect(d.reassignedTo, 4);
      expect(d.movedTransactionIds, [11, 12]);
      expect(d.deletedTransactionIds, isEmpty);
    });
  });

  group('category_view', () {
    test('groups into Income, Expense, Saving sections, defaults not deletable', () {
      final sections = toCategorySections([
        cat(1, 'Salary', 'INCOME', isDefault: true),
        cat(2, 'Food', 'EXPENSE', count: 1),
        cat(3, 'Kids', 'EXPENSE'),
      ]);

      expect(sections.map((s) => s.label), ['Income', 'Expense', 'Saving']);
      expect(sections[0].rows.single.canDelete, isFalse);
      expect(sections[1].rows.map((r) => r.subtitle), ['1 transaction', '0 transactions']);
      expect(sections[2].rows, isEmpty);
      expect(sections[2].emptyLabel, 'No saving categories yet.');
    });

    test('placeInList inserts sorted by name and replaces by id', () {
      final list = [cat(1, 'apple', 'EXPENSE'), cat(2, 'Cherry', 'EXPENSE')];

      final added = placeInList(list, cat(3, 'banana', 'EXPENSE'));
      final renamed = placeInList(added, cat(1, 'Zucchini', 'EXPENSE'));

      expect(added.map((c) => c.id), [1, 3, 2]);
      expect(renamed.map((c) => c.name), ['banana', 'Cherry', 'Zucchini']);
    });

    test('applyDeletion removes the category and adds moved transactions to the target', () {
      final list = [cat(1, 'Food', 'EXPENSE', count: 2), cat(2, 'Snacks', 'EXPENSE', count: 3)];

      final result = applyDeletion(
        list,
        const CategoryDeletion(
          categoryId: 2,
          reassignedTo: 1,
          movedTransactionIds: [10, 11, 12],
          deletedTransactionIds: [],
        ),
      );

      expect(result.map((c) => c.id), [1]);
      expect(result.single.transactionCount, 5);
    });
  });

  group('CategoryDeleteProvider', () {
    final food = cat(1, 'Food', 'EXPENSE', isDefault: true);
    final salary = cat(2, 'Salary', 'INCOME', isDefault: true);
    final snacks = cat(3, 'Snacks', 'EXPENSE', count: 2);
    final all = [food, salary, snacks];

    const response = CategoryDeletion(
      categoryId: 3,
      reassignedTo: 1,
      movedTransactionIds: [10, 11],
      deletedTransactionIds: [],
    );

    test('only offers categories of the same type to move to', () {
      final p = CategoryDeleteProvider(target: snacks, categories: all, onDeleted: (_) {});

      expect(p.moveOptions, [(id: 1, label: 'Food')]);
      expect(p.message, 'This category has 2 transactions. What should happen to them?');
    });

    test('needs a choice (and a target when moving) before it can confirm', () {
      final p = CategoryDeleteProvider(target: snacks, categories: all, onDeleted: (_) {});

      expect(p.canConfirm, isFalse);
      p.setChoice(DeleteChoice.move);
      expect(p.canConfirm, isFalse);
      p.setReassignTo(1);
      expect(p.canConfirm, isTrue);
      p.setChoice(DeleteChoice.delete);
      expect(p.canConfirm, isTrue);
      expect(p.confirmLabel, 'Delete all');
    });

    test('a category with no transactions can be deleted straight away', () {
      final empty = cat(4, 'Empty', 'EXPENSE');
      final p = CategoryDeleteProvider(target: empty, categories: all, onDeleted: (_) {});

      expect(p.hasTransactions, isFalse);
      expect(p.canConfirm, isTrue);
      expect(p.confirmLabel, 'Delete');
    });

    test('sends reassign_to when moving, and hands the response to onDeleted', () async {
      final api = FakeCategoryApi(response);
      CategoryDeletion? received;
      final p = CategoryDeleteProvider(
        target: snacks,
        categories: all,
        onDeleted: (d) => received = d,
        api: api,
      );
      p.setChoice(DeleteChoice.move);
      p.setReassignTo(1);

      final ok = await p.handleDelete();

      expect(ok, isTrue);
      expect(api.lastDelete, (id: 3, reassignTo: 1, deleteTransactions: false));
      expect(received, same(response));
    });

    test('sends delete_transactions when deleting them too', () async {
      final api = FakeCategoryApi(response);
      final p = CategoryDeleteProvider(target: snacks, categories: all, onDeleted: (_) {}, api: api);
      p.setChoice(DeleteChoice.delete);

      await p.handleDelete();

      expect(api.lastDelete, (id: 3, reassignTo: null, deleteTransactions: true));
    });
  });

  test('CategoryProvider.removeCategory updates the list from the delete response', () {
    final list = CategoryProvider(api: FakeCategoryApi(
      const CategoryDeletion(categoryId: 0, reassignedTo: null, movedTransactionIds: [], deletedTransactionIds: []),
    ));
    list.placeCategory(cat(1, 'Food', 'EXPENSE', count: 1));
    list.placeCategory(cat(3, 'Snacks', 'EXPENSE', count: 2));

    list.removeCategory(const CategoryDeletion(
      categoryId: 3,
      reassignedTo: 1,
      movedTransactionIds: [10, 11],
      deletedTransactionIds: [],
    ));

    expect(list.categories.map((c) => (c.id, c.transactionCount)), [(1, 3)]);
  });
}
