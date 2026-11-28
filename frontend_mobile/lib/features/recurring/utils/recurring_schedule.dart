// frontend_mobile\lib\features\recurring\utils\recurring_schedule.dart
//
// Dart copy of backend/src/api/recurring/utils/schedule.ts, which the backend
// scheduler uses (the web form asks GET /api/recurring/preview instead). Keep the two in step (test/recurring/recurring_schedule_test.dart
// mirrors backend/test/recurring/schedule.test.ts). Dates are `YYYY-MM-DD` and
// months `YYYY-MM` strings, which sort and compare correctly as plain text.

/// An item's schedule with its months turned into dates: [startDate] is the
/// 1st of the start month, [endDate] the last day of the end month.
class ScheduleRule {
  const ScheduleRule({
    required this.frequency,
    required this.dayOfMonth,
    required this.monthOfYear,
    required this.startDate,
    required this.endDate,
  });

  final String frequency;
  final int dayOfMonth;
  final int? monthOfYear;
  final String startDate;
  final String? endDate;
}

String _two(int n) => n.toString().padLeft(2, '0');
String _day(int year, int month, int day) => '$year-${_two(month)}-${_two(day)}';

({int year, int month, int day}) _parts(String date) {
  final p = date.split('-').map(int.parse).toList();
  return (year: p[0], month: p[1], day: p.length > 2 ? p[2] : 1);
}

int _compare(String a, String b) => a.compareTo(b);

/// Today's date in Malaysia (UTC+8, no daylight saving), like the backend.
String todayInMalaysia([DateTime? now]) {
  final my = (now ?? DateTime.now()).toUtc().add(const Duration(hours: 8));
  return _day(my.year, my.month, my.day);
}

String addDays(String date, int days) {
  final p = _parts(date);
  final d = DateTime.utc(p.year, p.month, p.day + days);
  return _day(d.year, d.month, d.day);
}

int _daysInMonth(int year, int month) => DateTime.utc(year, month + 1, 0).day;

/// The most days a month can have (29 for February), for checking a yearly day.
int maxDaysInMonth(int month) => _daysInMonth(2000, month);

String _dueInMonth(int year, int month, int day) {
  final days = _daysInMonth(year, month);
  return _day(year, month, day < days ? day : days);
}

String monthStart(String month) => '$month-01';

String monthEnd(String month) {
  final p = _parts('$month-01');
  return _day(p.year, p.month, _daysInMonth(p.year, p.month));
}

ScheduleRule toScheduleRule({
  required String frequency,
  required int dayOfMonth,
  required int? monthOfYear,
  required String startMonth,
  required String? endMonth,
}) =>
    ScheduleRule(
      frequency: frequency,
      dayOfMonth: dayOfMonth,
      monthOfYear: frequency == 'YEARLY' ? monthOfYear : null,
      startDate: monthStart(startMonth),
      endDate: endMonth == null ? null : monthEnd(endMonth),
    );

/// The first due date on or after [from] (and the start date), or null when
/// that's past the end date.
String? nextDueDate(ScheduleRule rule, String from) {
  final lower = _compare(from, rule.startDate) > 0 ? from : rule.startDate;
  final p = _parts(lower);

  String due;
  if (rule.frequency == 'MONTHLY') {
    due = _dueInMonth(p.year, p.month, rule.dayOfMonth);
    if (_compare(due, lower) < 0) {
      due = p.month == 12
          ? _dueInMonth(p.year + 1, 1, rule.dayOfMonth)
          : _dueInMonth(p.year, p.month + 1, rule.dayOfMonth);
    }
  } else {
    final dueMonth = rule.monthOfYear ?? 1;
    due = _dueInMonth(p.year, dueMonth, rule.dayOfMonth);
    if (_compare(due, lower) < 0) due = _dueInMonth(p.year + 1, dueMonth, rule.dayOfMonth);
  }

  return rule.endDate != null && _compare(due, rule.endDate!) > 0 ? null : due;
}

/// The due dates from [from] on, up to [max] of them.
List<String> listDueDates(ScheduleRule rule, String from, int max) {
  final dates = <String>[];
  var next = nextDueDate(rule, from);
  while (next != null && dates.length < max) {
    dates.add(next);
    next = nextDueDate(rule, addDays(next, 1));
  }
  return dates;
}
