import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import '../models/metrics.dart';

/// Bar chart of the suit's live operational telemetry (resonance, friction,
/// and distance normalized to 0..1). Only data points whose label matches
/// [query] are shown.
class OperationalBarChart extends StatelessWidget {
  final OperationalMetrics metrics;
  final String query;

  const OperationalBarChart({
    super.key,
    required this.metrics,
    this.query = '',
  });

  static const _labels = ['Resonance', 'Friction', 'Distance'];
  static const _colors = [
    Color(0xFF60A5FA),
    Color(0xFFF472B6),
    Color(0xFFFBBF24),
  ];

  @override
  Widget build(BuildContext context) {
    final allValues = [
      metrics.resonance,
      metrics.friction,
      metrics.distanceNormalized,
    ];

    final q = query.trim().toLowerCase();
    final labels = <String>[];
    final values = <double>[];
    final colors = <Color>[];
    for (var i = 0; i < _labels.length; i++) {
      if (q.isEmpty || _labels[i].toLowerCase().contains(q)) {
        labels.add(_labels[i]);
        values.add(allValues[i]);
        colors.add(_colors[i]);
      }
    }

    if (labels.isEmpty) {
      return const Center(
        child: Text(
          'No matching data points',
          style: TextStyle(color: Colors.grey, fontSize: 13),
        ),
      );
    }

    return BarChart(
      BarChartData(
        maxY: 1.0,
        barGroups: List.generate(labels.length, (i) {
          return BarChartGroupData(
            x: i,
            barRods: [
              BarChartRodData(
                toY: values[i],
                color: colors[i],
                width: 26,
                borderRadius: BorderRadius.circular(4),
              ),
            ],
          );
        }),
        titlesData: FlTitlesData(
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 34,
              getTitlesWidget: (value, _) {
                final i = value.toInt();
                if (i < 0 || i >= labels.length) return const SizedBox.shrink();
                return Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(
                    labels[i],
                    style: const TextStyle(fontSize: 10, color: Colors.grey),
                  ),
                );
              },
            ),
          ),
          leftTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              reservedSize: 30,
              interval: 0.25,
              getTitlesWidget: (value, _) => Text(
                value.toStringAsFixed(1),
                style: const TextStyle(fontSize: 9, color: Colors.grey),
              ),
            ),
          ),
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles:
              const AxisTitles(sideTitles: SideTitles(showTitles: false)),
        ),
        gridData: FlGridData(
          show: true,
          drawVerticalLine: false,
          horizontalInterval: 0.25,
          getDrawingHorizontalLine: (v) =>
              const FlLine(color: Color(0x22FFFFFF), strokeWidth: 1),
        ),
        borderData: FlBorderData(show: false),
      ),
    );
  }
}
