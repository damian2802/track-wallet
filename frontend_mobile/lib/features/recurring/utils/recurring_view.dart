import '../../../shared/utils/format.dart';
import '../../categories/model/category.dart';
import '../model/recurring_item.dart';
import 'recurring_schedule.dart';

const _shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/// `2026-12-05` → `5 Dec 2026`.
String formatDay(String day) {
  final p = day.split('-').map(int.parse).toList();
  return '${p[2]} ${_shortMonths[p[1] - 1]} ${p[0]}';
}

/// `2027-02` → `Feb 2027`.
String formatShortMonth(String month) {
  final p = month.split('-').map(int.parse).toList();
  return '${_shortMonths[p[1] - 1]} ${p[0]}';
}

String _ordinal(int n) {
  final tens = n % 100;
  if (tens >= 11 && tens <= 13) return '${n}th';
  return '$n${switch (n % 10) { 1 => 'st', 2 => 'nd', 3 => 'rd', _ => 'th' }}';
}

/// `Monthly on the 5th`, `Monthly on the 31st (or the last day)`, `Yearly on 12 Mar`.
String scheduleLabel(RecurringItem r) {
  if (r.isYearly) return 'Yearly on ${r.dayOfMonth} ${_shortMonths[(r.monthOfYear ?? 1) - 1]}';
  final lastDay = r.dayOfMonth > 28 ? ' (or the last day)' : '';
  return 'Monthly on the ${_ordinal(r.dayOfMonth)}$lastDay';
}

enum RecurringStatus { active, inactive, ended }

/// How an item ends in the form: never, in a month (or year), or after a number of payments.
enum RecurringEnds { never, on, after }

RecurringStatus recurringStatus(RecurringItem r) =>
    r.isEnded ? RecurringStatus.ended : (r.active ? RecurringStatus.active : RecurringStatus.inactive);

/// A recurring item with its display values ready to render.
class RecurringRow {
  const RecurringRow({
    required this.item,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.nextLabel,
    required this.kind,
    required this.statusLabel,
    required this.canToggle,
  });

  final RecurringItem item;
  final String title;

  /// `Subscription · Monthly on the 5th · Until Feb 2027`.
  final String subtitle;
  final String amountLabel;

  /// `Next: 5 Dec 2026`, `Not active` or `Ended`.
  final String nextLabel;
  final CategoryKind kind;

  /// `Not active` / `Ended`, null while active.
  final String? statusLabel;

  /// An ended item can't be switched back on (its dates are used up).
  final bool canToggle;
}

RecurringRow toRecurringRow(RecurringItem r) {
  final status = recurringStatus(r);
  return RecurringRow(
    item: r,
    title: r.description,
    subtitle: [
      r.categoryName,
      scheduleLabel(r),
      if (r.endMonth != null) 'Until ${formatShortMonth(r.endMonth!)}',
      if (r.savingAccountName != null) 'Into ${r.savingAccountName}',
    ].join(' · '),
    amountLabel: formatCurrency(r.amount),
    nextLabel: switch (status) {
      RecurringStatus.ended => 'Ended',
      RecurringStatus.inactive => 'Not active',
      RecurringStatus.active => 'Next: ${formatDay(r.nextRunDate!)}',
    },
    kind: categoryKindOf(r.categoryType),
    statusLabel: switch (status) {
      RecurringStatus.ended => 'Ended',
      RecurringStatus.inactive => 'Not active',
      RecurringStatus.active => null,
    },
    canToggle: status != RecurringStatus.ended,
  );
}

/// Same order as the backend: active by next date, then not active, ended last.
List<RecurringItem> sortRecurring(List<RecurringItem> list) => [...list]..sort((a, b) {
    final ended = (a.isEnded ? 1 : 0) - (b.isEnded ? 1 : 0);
    if (ended != 0) return ended;
    final active = (b.active ? 1 : 0) - (a.active ? 1 : 0);
    if (active != 0) return active;
    final next = (a.nextRunDate ?? '').compareTo(b.nextRunDate ?? '');
    return next != 0 ? next : a.id.compareTo(b.id);
  });

String _joinDates(List<String> dates) {
  final labels = dates.map(formatDay).toList();
  if (labels.length == 1) return labels.first;
  return '${labels.sublist(0, labels.length - 1).join(', ')} and ${labels.last}';
}

/// What will happen, with the same rules as the backend scheduler:
/// `3 transactions: 12 Dec 2026, 12 Jan 2027 and 12 Feb 2027, then it ends.`
/// [from] is the date the next one is worked out from; [isEdit] prefixes
/// `From now on: `.
String scheduleSummary(ScheduleRule rule, String from, {required bool isEdit, required bool endless}) {
  const maxDates = 1200; // monthly for 100 years
  final every = rule.frequency == 'MONTHLY' ? 'every month' : 'every year';

  String text;
  if (endless) {
    final first = listDueDates(rule, from, 1);
    text = 'first on ${formatDay(first.first)}, then $every.';
  } else {
    final dates = listDueDates(rule, from, maxDates);
    if (dates.isEmpty) {
      text = "no transaction will be added: there's no date left before it ends.";
    } else {
      final count = '${dates.length} transaction${dates.length == 1 ? '' : 's'}';
      text = dates.length <= 4
          ? '$count: ${_joinDates(dates)}, then it ends.'
          : '$count, from ${formatDay(dates.first)} to ${formatDay(dates.last)}, then it ends.';
    }
  }
  if (isEdit) return 'From now on: $text';
  return text[0].toUpperCase() + text.substring(1);
}
