import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../utils/category_chart.dart';

typedef DonutSliceView = ({DonutSlice slice, bool isActive, bool isDimmed});

/// A ring of category slices with the total (or the tapped slice) in the hole.
/// Pure UI: a tap is reported as its position from the centre, as fractions of
/// the radius, and the provider works out which slice it was.
class CategoryDonut extends StatelessWidget {
  const CategoryDonut({
    super.key,
    required this.slices,
    required this.centerValue,
    required this.centerLabel,
    required this.semanticsLabel,
    required this.onTapAt,
  });

  final List<DonutSliceView> slices;
  final String centerValue;
  final String centerLabel;
  final String semanticsLabel;
  final void Function(double dx, double dy) onTapAt;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.extension<AppColors>()!;

    return AspectRatio(
      aspectRatio: 1,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final size = constraints.biggest.shortestSide;
          final radius = size / 2 * 0.82;
          return GestureDetector(
            onTapDown: (details) {
              final center = Offset(constraints.maxWidth / 2, constraints.maxHeight / 2);
              final d = details.localPosition - center;
              onTapAt(d.dx / radius, d.dy / radius);
            },
            child: Semantics(
              label: semanticsLabel,
              child: CustomPaint(
                painter: _DonutPainter(
                  slices: slices,
                  colorOf: colors.chartColor,
                  track: theme.colorScheme.surfaceContainerHighest,
                  radius: radius,
                ),
                child: Center(
                  child: Padding(
                    padding: EdgeInsets.all(size * 0.25),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        FittedBox(child: Text(centerValue, style: theme.textTheme.titleMedium)),
                        Text(
                          centerLabel,
                          style: theme.textTheme.bodySmall,
                          textAlign: TextAlign.center,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _DonutPainter extends CustomPainter {
  _DonutPainter({required this.slices, required this.colorOf, required this.track, required this.radius});

  final List<DonutSliceView> slices;
  final Color Function(int?) colorOf;
  final Color track;
  final double radius;

  static const _stroke = 18.0;
  static const _gapPx = 2.0;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final rect = Rect.fromCircle(center: center, radius: radius);
    canvas.drawCircle(center, radius, Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = _stroke
      ..color = track);

    // A 2px gap between slices; a single slice is a full ring.
    final gap = slices.length > 1 ? _gapPx / radius : 0.0;
    for (final s in slices) {
      final sweep = math.max(s.slice.sweep * 2 * math.pi - gap, 0.02);
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = s.isActive ? _stroke + 5 : _stroke
        ..color = colorOf(s.slice.colorSlot).withValues(alpha: s.isDimmed ? 0.35 : 1);
      canvas.drawArc(rect, -math.pi / 2 + s.slice.start * 2 * math.pi + gap / 2, sweep, false, paint);
    }
  }

  @override
  bool shouldRepaint(_DonutPainter old) => old.slices != slices || old.radius != radius || old.track != track;
}
