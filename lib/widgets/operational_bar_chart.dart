import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import '../models/metrics.dart';

/// Bar chart of the suit's live operational telemetry (resonance, friction,
/// and distance normalized to 0..1).
class OperationalBarChart extends StatelessWidget {
  final OperationalMetrics metrics;

  const OperationalBarChart({super.key, required this.metrics});

  static const _labels = ['Resonance', 'Friction', 'Distance'];
  static const _colors = [
    Color(0xFF60A5FA),
    Color(0xFFF472B6),
    Color(0xFFFBBF24),
  ];

  @override
  Widget build(BuildContext context) {
    final values = [
      metrics.resonance,
      metrics.friction,
      metrics.distanceNormalized,
    ];
    return BarChart(
      BarChartData(
        maxY: 1.0,
        barGroups: List.generate(3, (i) {
          return BarChartGroupData(
            x: i,
            barRods: [
              BarChartRodData(
                toY: values[i],
                color: _colors[i],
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
                if (i < 0 || i >= 3) return const SizedBox.shrink();
                return Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(
                    _labels[i],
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
